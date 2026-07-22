export interface FieldValidation {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  /** Regex source string, e.g. "^[^@]+@[^@]+\\.[^@]+$" */
  pattern?: string;
  /** Overrides the default error message (used mainly for `pattern`). */
  message?: string;
}

export interface FieldVisibility {
  /** id of the field this field's visibility depends on */
  field: string;
  operator: "equals";
  value: string;
}

interface BaseFieldSchema {
  id: string;
  label: string;
  validation?: FieldValidation;
  visibility?: FieldVisibility;
}

export type InputFieldType = "text" | "email" | "password" | "number";

export interface InputFieldSchema extends BaseFieldSchema {
  type: InputFieldType;
  placeholder?: string;
}

export interface TextareaFieldSchema extends BaseFieldSchema {
  type: "textarea";
  placeholder?: string;
  rows?: number;
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectFieldSchema extends BaseFieldSchema {
  type: "select";
  options: SelectOption[];
}

export type FieldSchema = InputFieldSchema | TextareaFieldSchema | SelectFieldSchema;

export type FormSchema = FieldSchema[];

/** All field values live here, keyed by field id — never as individual state variables. */
export type FormValues = Record<string, string>;

export type FormErrors = Partial<Record<string, string>>;

/** Shape passed to onSubmit: numbers are coerced for `number` fields, everything else stays a string. */
export type FormSubmitValues = Record<string, string | number>;
