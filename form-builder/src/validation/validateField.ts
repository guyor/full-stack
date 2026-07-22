import type { FieldValidation } from "../types/schema";

type RuleChecker = (value: string, validation: FieldValidation) => string | null;

/**
 * One entry per supported validation rule. Adding a new rule (e.g. `min`/`max`
 * for numbers) means adding one entry here and one optional field on
 * FieldValidation — nothing else changes.
 */
const ruleCheckers: RuleChecker[] = [
  (value, { required }) => (required && value.trim() === "" ? "This field is required." : null),
  (value, { minLength }) =>
    minLength !== undefined && value.length > 0 && value.length < minLength
      ? `Must be at least ${minLength} characters.`
      : null,
  (value, { maxLength }) =>
    maxLength !== undefined && value.length > maxLength
      ? `Must be at most ${maxLength} characters.`
      : null,
  (value, { pattern, message }) =>
    pattern && value.length > 0 && !new RegExp(pattern).test(value)
      ? message ?? "Invalid format."
      : null,
];

/** Runs every applicable rule against a single field's value; returns the first error, or null. */
export function validateField(value: string, validation?: FieldValidation): string | null {
  if (!validation) return null;
  for (const check of ruleCheckers) {
    const error = check(value, validation);
    if (error) return error;
  }
  return null;
}
