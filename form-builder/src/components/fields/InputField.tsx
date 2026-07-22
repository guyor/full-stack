import type { InputFieldSchema } from "../../types/schema";
import type { FieldComponentProps } from "./types";
import { FieldWrapper } from "./FieldWrapper";
import { errorMessageId } from "./errorMessageId";

export function InputField({ field, value, error, onChange }: FieldComponentProps<InputFieldSchema>) {
  return (
    <FieldWrapper id={field.id} label={field.label} error={error}>
      <input
        id={field.id}
        type={field.type}
        value={value}
        placeholder={field.placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorMessageId(field.id) : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldWrapper>
  );
}
