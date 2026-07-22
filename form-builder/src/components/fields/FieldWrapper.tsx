import type { ReactNode } from "react";
import { errorMessageId } from "./errorMessageId";

interface FieldWrapperProps {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}

export function FieldWrapper({ id, label, error, children }: FieldWrapperProps) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={errorMessageId(id)} className="form-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
