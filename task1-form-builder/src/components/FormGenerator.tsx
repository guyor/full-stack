import { Fragment, useState } from "react";
import type { FormEvent } from "react";
import type { FormSchema, FormValues, FormErrors, FormSubmitValues } from "../types/schema";
import { validateField } from "../validation/validateField";
import { isFieldVisible } from "../validation/visibility";
import { renderField } from "./renderField";

export interface FormGeneratorProps {
  schema: FormSchema;
  onSubmit: (data: FormSubmitValues) => void;
}

function initializeValues(schema: FormSchema): FormValues {
  return Object.fromEntries(schema.map((field) => [field.id, ""]));
}

function validateVisibleFields(schema: FormSchema, values: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const field of schema) {
    if (!isFieldVisible(field, values)) continue;
    const error = validateField(values[field.id] ?? "", field.validation);
    if (error) errors[field.id] = error;
  }
  return errors;
}

function buildSubmitValues(schema: FormSchema, values: FormValues): FormSubmitValues {
  const result: FormSubmitValues = {};
  for (const field of schema) {
    if (!isFieldVisible(field, values)) continue;
    const raw = values[field.id] ?? "";
    result[field.id] = field.type === "number" && raw !== "" ? Number(raw) : raw;
  }
  return result;
}

export function FormGenerator({ schema, onSubmit }: FormGeneratorProps) {
  const [values, setValues] = useState<FormValues>(() => initializeValues(schema));
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  function handleChange(id: string, value: string) {
    const nextValues = { ...values, [id]: value };
    setValues(nextValues);
    if (submitted) {
      setErrors(validateVisibleFields(schema, nextValues));
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    const nextErrors = validateVisibleFields(schema, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      onSubmit(buildSubmitValues(schema, values));
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {schema.length === 0 && <p>No fields to display.</p>}
      {schema
        .filter((field) => isFieldVisible(field, values))
        .map((field) => (
          <Fragment key={field.id}>
            {renderField(field, values[field.id] ?? "", errors[field.id], (value) => handleChange(field.id, value))}
          </Fragment>
        ))}
      <button type="submit">Submit</button>
    </form>
  );
}
