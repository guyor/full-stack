interface UnsupportedFieldProps {
  id: string;
  label: string;
  type: string;
}

/**
 * Rendered when a schema field's `type` doesn't match any known renderer.
 * Schemas can arrive from JSON at runtime, so this case can be hit even
 * though the FieldSchema union claims to be exhaustive at compile time.
 */
export function UnsupportedField({ id, label, type }: UnsupportedFieldProps) {
  return (
    <div className="form-field form-field--unsupported" role="alert">
      Unsupported field type "{type}" for "{label}" (id: {id}).
    </div>
  );
}
