import type { SelectFieldSchema } from "../../types/schema";
import type { FieldComponentProps } from "./types";
import { FieldWrapper } from "./FieldWrapper";
import { errorMessageId } from "./errorMessageId";

export function SelectField({ field, value, error, onChange }: FieldComponentProps<SelectFieldSchema>) {
  return (
    <FieldWrapper id={field.id} label={field.label} error={error}>
      <select
        id={field.id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorMessageId(field.id) : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" disabled>
          Select…
        </option>
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}
