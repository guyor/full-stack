# Dynamic Form Builder

A generic `<FormGenerator schema={schema} onSubmit={handleSubmit} />` component
that renders a fully working, validated HTML form from a JSON schema. Field
types, state, and validation rules are all schema-driven — no field is
hardcoded.

## Setup

```bash
npm install
npm run dev      # start the dev server (demo app in src/App.tsx)
npm run build    # type-check + production build
npm run lint     # oxlint
```

## Structure

- `src/types/schema.ts` — schema, form state, and validation types (a
  discriminated union on `type` so each field's own config, e.g. a select's
  `options`, is properly narrowed).
- `src/validation/validateField.ts` — a registry of rule checkers
  (`required`, `minLength`, `maxLength`, `pattern`). Adding a new rule is one
  entry here plus one optional field on `FieldValidation`.
- `src/validation/visibility.ts` — conditional visibility (bonus).
- `src/components/renderField.tsx` — the single dispatch point from a field's
  `type` to its renderer. The switch is exhaustive at compile time (adding a
  variant to `FieldSchema` without a case is a type error); at runtime, an
  unrecognized `type` (e.g. schema loaded from untyped JSON) falls back to a
  visible "unsupported field type" message instead of crashing.
- `src/components/fields/` — one component per rendered element
  (`InputField` covers text/email/password/number, plus `TextareaField`,
  `SelectField`), sharing a `FieldWrapper` for the label/error markup.
- `src/components/FormGenerator.tsx` — owns the single `values`/`errors`
  state objects (keyed by field `id`), validation-on-submit (and
  re-validation on change once a submit has been attempted), and building the
  payload passed to `onSubmit`.

## Assumptions / design decisions

- **Schema shape**: `FormSchema` is a flat array of field objects (not, say,
  `{ fields: [...] }`) — the simplest shape that satisfies "a JSON schema
  describing form fields."
- **Submitted value types**: everything is kept as a string in internal
  state (since that's what DOM inputs give you); on submit, `number` fields
  are coerced to JS `number`, everything else stays a string.
- **Field types implemented**: `text`, `email`, `password`, `number`,
  `textarea`, `select` — the set implied by the spec's example schema and the
  bonus's `team_size`/`role` fields.
- **Validation error display**: one error per field (the first failing rule,
  in `required → minLength → maxLength → pattern` order), shown below the
  field — matches "display the error below the relevant field" without
  stacking multiple messages.
- **Conditional visibility (bonus A)**: implemented for the `equals`
  operator from the spec's example. Extending to `notEquals`, `in`, or
  `greaterThan` is a matter of adding cases to the `switch` in
  `visibility.ts` — `operator` is already a discriminant on
  `FieldVisibility`, so each new operator can carry its own comparison value
  shape (e.g. `in` taking an array) without touching any caller.
- **Hidden fields**: a field hidden by conditional visibility is excluded
  from both validation and the submitted payload, not just visually hidden —
  treating "not visible" as "not part of the form" for that submission.
- **Accessibility (bonus B)**: native `<label htmlFor>`/`id` pairing,
  `aria-invalid` and `aria-describedby` on errored fields, and an `id`'d
  `role="alert"` error message. Keyboard navigation relies on using native
  `<input>`/`<select>`/`<textarea>`/`<button>` elements throughout rather
  than custom widgets, so it comes for free.
- **Styling**: intentionally minimal/plain (per the spec: "we care about
  code structure, not pixel-perfect design"). No visual design pass was
  done.

## Challenges

- TypeScript's exhaustive-switch narrowing types the `default` branch of
  `renderField`'s switch as `never`, which blocks accessing `.id`/`.label`
  on it — but the runtime-unknown-type case is exactly the scenario that
  branch needs to handle (a schema built from untyped JSON isn't guaranteed
  to match `FieldSchema` just because the variable is typed that way).
  Resolved with a single, narrowly-scoped cast back to the shape every field
  variant actually shares (`{ id, label, type }`), keeping the exhaustiveness
  check for legitimate new variants while still degrading gracefully instead
  of crashing on a genuinely bad `type` at runtime.

## What I'd do with more time

- Support more validation rules generically (e.g. `min`/`max` for numeric
  fields) and more visibility operators (`notEquals`, `in`, `greaterThan`).
- Add an automated test suite (the implementation was verified manually via
  a Playwright driver script exercising the golden path, validation errors,
  and conditional visibility, but no tests are checked into the repo).
