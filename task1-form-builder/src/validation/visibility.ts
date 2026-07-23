import type { FieldSchema, FormValues } from "../types/schema";

/**
 * Adding `notEquals` / `in` / `greaterThan` later is a matter of adding a case
 * here — the schema's `operator` field is already a discriminant, so each new
 * operator can carry its own comparison value shape without touching callers.
 */
export function isFieldVisible(field: FieldSchema, values: FormValues): boolean {
  if (!field.visibility) return true;

  const { field: dependsOnId, operator, value: expected } = field.visibility;
  const actual = values[dependsOnId] ?? "";

  switch (operator) {
    case "equals":
      return actual === expected;
    default:
      return true;
  }
}
