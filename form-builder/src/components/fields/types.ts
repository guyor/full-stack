export interface FieldComponentProps<F> {
  field: F;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}
