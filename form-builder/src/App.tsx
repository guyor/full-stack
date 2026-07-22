import { useState } from "react";
import { FormGenerator } from "./components/FormGenerator";
import type { FormSchema, FormSubmitValues } from "./types/schema";
import "./App.css";

const exampleSchema: FormSchema = [
  {
    id: "full_name",
    type: "text",
    label: "Full name",
    validation: { required: true },
  },
  {
    id: "email",
    type: "email",
    label: "Email address",
    validation: {
      required: true,
      pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
      message: "Invalid email format",
    },
  },
  {
    id: "role",
    type: "select",
    label: "Role",
    options: [
      { label: "Manager", value: "manager" },
      { label: "Contributor", value: "contributor" },
    ],
    validation: { required: true },
  },
  {
    id: "team_size",
    type: "number",
    label: "How many people in your team?",
    visibility: { field: "role", operator: "equals", value: "manager" },
  },
  {
    id: "password",
    type: "password",
    label: "Password",
    validation: { required: true, minLength: 8 },
  },
  {
    id: "bio",
    type: "textarea",
    label: "Bio",
    placeholder: "I love building things.",
  },
];

function App() {
  const [submitted, setSubmitted] = useState<FormSubmitValues | null>(null);

  function handleSubmit(data: FormSubmitValues) {
    setSubmitted(data);
  }

  return (
    <main>
      <h1>Dynamic Form Builder</h1>
      <FormGenerator schema={exampleSchema} onSubmit={handleSubmit} />
      {submitted && (
        <section aria-label="Submitted data">
          <h2>Submitted data</h2>
          <pre>{JSON.stringify(submitted, null, 2)}</pre>
        </section>
      )}
    </main>
  );
}

export default App;
