# Contract Repository — Architecture Design

## 1. Product framing

This isn't a generic file store — it's Google Drive/Dropbox shaped, but the
unit of value is a **contract**, not a file. The product implications that
drive the architecture:

- A contract is rarely one file. A single deal accumulates a master
  agreement, amendments, exhibits, redlines, and correspondence — all
  related, at different points in time.
- Contracts carry structured facts (sign date, counterparty, value,
  jurisdiction, renewal date) that legal/ops/finance need to **query across
  the whole repository**, not read out of one document at a time. Some of
  these facts are typed in by a person; some are extracted by a machine
  (OCR/NLP) from the document content.
- A contract has a **lifecycle with different rules at each stage**:
  editable during negotiation, essentially frozen after signature. The
  system needs to know which stage a document is in and enforce what's
  allowed there — this isn't just a status label, it's behavior.

Representative user stories the design needs to support:
- "Show me every contract signed in Q1 with a value over $50k."
- "Show me everything related to this MSA — amendments, exhibits, the
  original redlines."
- "Move this contract from negotiation to signing" (and have the system
  stop allowing silent edits once it's signed).
- "This field was extracted automatically — flag it so someone can confirm
  it before we trust it for reporting."

## 2. High-level architecture

```mermaid
flowchart TB
    Client["Web client"] --> API["API layer (Spring Boot)"]

    API --> DocSvc["Document Service"]
    API --> FieldSvc["Custom Fields Service"]
    API --> RelSvc["Relations Service"]
    API --> LifecycleSvc["Lifecycle Service"]

    DocSvc --> Blob[("Object storage\n(raw file bytes)")]
    DocSvc --> DB[("PostgreSQL\n(metadata, relations,\nfield values, lifecycle)")]
    FieldSvc --> DB
    RelSvc --> DB
    LifecycleSvc --> DB

    DocSvc --> Queue["Event bus / queue"]
    LifecycleSvc --> Queue
    Queue --> Processing["Document processing worker\n(format extraction, OCR,\nmachine-generated fields)"]
    Queue --> Notify["Notification / e-sign\nintegration worker"]
    Processing --> Blob
    Processing --> DB

    DB -.optional, at scale.-> Search[("Search / filter index\n(OpenSearch)")]
```

Four services behind one API, sharing one relational database as the source
of truth, with async workers handling anything that shouldn't block a
request (format processing, notifications, e-signature callbacks).

## 3. Document storage (multiple formats)

- Every document is a **metadata row** (id, name, mime type, size, storage
  key, version, uploaded_by) plus a **blob** in object storage (S3-compatible),
  keyed by a content hash or UUID.
- Object storage doesn't care what format the bytes are — that's what makes
  "different formats" a non-problem at the storage layer. Format-specific
  work (text extraction, thumbnail/preview generation, OCR for scanned
  documents) happens asynchronously in the **Document Processing worker**,
  using existing libraries rather than custom parsers per format (e.g.
  Apache Tika for text/metadata extraction across formats, Tesseract for
  OCR on scans/images).
- Versioning: an edit creates a new version row pointing at the same
  document id; content-addressable storage means identical bytes are never
  stored twice.

## 4. Relations between files

- Modeled as a **graph over documents**: a `document_relations` table
  (`from_document_id`, `to_document_id`, `relation_type`, `created_at`).
  `relation_type` is an enum — `amendment_of`, `supersedes`, `attachment_of`,
  `related_to`, `counterpart_of`, etc.
- Indexed foreign keys in both directions support traversal either way
  ("what does this amend" / "what amends this").
- For "show me the whole contract family" queries, a recursive CTE
  (`WITH RECURSIVE` in Postgres) walks the relation graph. A dedicated graph
  database (Neo4j) is the obvious alternative, but it's not justified at
  this stage — contract relation graphs are shallow (a handful of hops), and
  introducing a second database for that is over-engineering until traversal
  depth or query complexity actually demands it.

## 5. Custom fields (the hardest piece)

This is the piece most in tension: field names aren't known ahead of time
(same problem as the Task 1 form schema), yet the whole point is fast,
reliable filtering across potentially many thousands of documents — which
usually wants a fixed, indexable schema. Two options, and the choice made:

- **Definitions table + typed value table (EAV-style)**: a
  `custom_field_definitions` table (`id`, `key`, `label`, `data_type`,
  `created_by: user | system`) gives every field a single shared identity —
  so "Sign date" means the same thing everywhere it's used, which is exactly
  what cross-document filtering requires. A `custom_field_values` table
  (`document_id`, `field_definition_id`, plus **typed** columns —
  `value_text`, `value_number`, `value_date`, `value_bool` — rather than one
  stringly-typed column) keeps each data type properly indexable.
- **JSONB column on the document row** is the simpler alternative — easier
  to write, naturally flexible — but weaker for enforcing one shared
  definition of a field across documents, and worse for indexing mixed
  types cleanly.

**Decision**: definitions + typed value table as the source of truth, since
the "filter across multiple documents by a shared custom field" requirement
is explicit and central. Start filtering directly against Postgres (typed
columns are indexable as-is); introduce a dedicated search index
(OpenSearch) only if/when query volume or faceting complexity outgrows what
Postgres indexes comfortably handle — not on day one.

Machine-generated fields use the same two tables with `created_by = system`
plus a `confidence` column, so the UI can visibly flag an extracted "sign
date" as unconfirmed until a human accepts it — machine- and human-provided
fields share one model rather than being two parallel systems.

## 6. Document lifecycle (initiation → negotiation → signing)

```mermaid
stateDiagram-v2
    [*] --> Initiation
    Initiation --> Negotiation: send for review
    Negotiation --> Negotiation: redline / counter
    Negotiation --> Signing: all parties agree
    Signing --> Signed: all signatures collected
    Signing --> Negotiation: signature rejected / recalled
    Signed --> [*]
```

- An explicit `lifecycle_state` column plus a `lifecycle_transitions` audit
  table (`document_id`, `from_state`, `to_state`, `actor`, `timestamp`,
  `reason`) — so state changes are enumerable and auditable, not inferred.
- The **Lifecycle Service** is where stage-specific rules actually live:
  edits are only accepted in `Initiation`/`Negotiation`; entering `Signing`
  locks the content and kicks off an e-signature provider integration
  (DocuSign/Adobe Sign) via the event queue; the provider's webhook callback
  drives the `Signing → Signed` transition, at which point the document
  becomes immutable — any further change is a new version linked back via an
  `amendment_of` relation, not an in-place edit.
- Modeling this as an explicit state machine (rather than a free-form status
  string) makes invalid transitions impossible by construction, which
  matters more here than almost anywhere else in the system: a "signed"
  contract silently becoming editable is a real business/legal risk, not
  just a UX bug.

## 7. Hardest pieces and technology choices

| Piece | Why it's hard | Choice | Why |
|---|---|---|---|
| Custom fields, filterable at scale | Schema unknown ahead of time, but needs to filter fast across documents | Postgres: definitions table + typed value columns | Gets a shared field vocabulary and indexable types without a second system; add a search index later only if needed |
| Multi-format documents | Every format needs different content handling (text, OCR, preview) | Async worker using Tika/Tesseract, blobs in object storage | Storage layer stays format-agnostic; format-specific work is isolated and doesn't block uploads |
| Lifecycle correctness | A wrong stage transition (e.g. editing after signing) is a real risk, not just a bug | Explicit state machine + audit table | Invalid transitions become structurally impossible, and every change is traceable |
| Relations between files | Need graph-shaped queries ("show the whole family") | Adjacency table + recursive CTE in Postgres | Matches expected graph depth without standing up a separate graph database |

**Overall backend choice: Spring Boot (Java).** It gives a REST API layer,
a service layer per domain (Document/Fields/Relations/Lifecycle), clean
Spring Data JPA access to Postgres, and straightforward integration points
for async work (Spring Events locally, or a Kafka/SQS listener for the
processing and notification workers) — a good fit for a system that's
fundamentally "several coordinated services over one relational store,"
without requiring a more complex microservices split up front.

## 8. Tradeoffs / what I'd do differently with more time

- Start with Postgres-only filtering (typed columns, indexed) and defer
  OpenSearch entirely until real usage shows it's needed — avoids standing
  up a second data store speculatively.
- Start with a plain state column plus the transitions table before
  reaching for a state-machine library (e.g. Spring State Machine); only
  adopt one if the lifecycle grows more states or branches than the diagram
  above.
- E-signature provider integration is treated as a pluggable interface
  behind the `Signing` state rather than committing to a specific vendor
  now — the actual provider is a later, more product-driven decision.
- Didn't design multi-tenancy/permissions in depth here (who can see/edit
  which contracts) — worth a dedicated pass, since for a contract system
  access control is arguably as important as storage.
