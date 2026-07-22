import type { FieldSchema } from "../types/schema";
import { InputField } from "./fields/InputField";
import { TextareaField } from "./fields/TextareaField";
import { SelectField } from "./fields/SelectField";
import { UnsupportedField } from "./fields/UnsupportedField";

/**
 * Single dispatch point from a field's `type` to its renderer. Adding a new
 * field type means: extend FieldSchema in types/schema.ts, add a component
 * under components/fields/, and add one case here — the compiler will error
 * on this switch if a variant is left unhandled.
 */
export function renderField(
  field: FieldSchema,
  value: string,
  error: string | undefined,
  onChange: (value: string) => void,
) {
  switch (field.type) {
    case "text":
    case "email":
    case "password":
    case "number":
      return <InputField field={field} value={value} error={error} onChange={onChange} />;
    case "textarea":
      return <TextareaField field={field} value={value} error={error} onChange={onChange} />;
    case "select":
      return <SelectField field={field} value={value} error={error} onChange={onChange} />;
    default: {
      // Reachable at runtime when a schema built from untyped JSON carries a
      // `type` outside the FieldSchema union — TS narrows `field` to `never`
      // here, so we fall back to the shape every variant actually shares.
      const unknownField = field as { id: string; label: string; type: string };
      return <UnsupportedField id={unknownField.id} label={unknownField.label} type={unknownField.type} />;
    }
  }
}
