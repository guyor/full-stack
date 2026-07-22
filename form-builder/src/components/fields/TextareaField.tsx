import type { TextareaFieldSchema } from "../../types/schema";
import type { FieldComponentProps } from "./types";
import { FieldWrapper } from "./FieldWrapper";
import { errorMessageId } from "./errorMessageId";

export function TextareaField({ field, value, error, onChange }: FieldComponentProps<TextareaFieldSchema>) {
  return (
    <FieldWrapper id={field.id} label={field.label} error={error}>
      <textarea
        id={field.id}
        value={value}
        placeholder={field.placeholder}
        rows={field.rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorMessageId(field.id) : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldWrapper>
  );
}
