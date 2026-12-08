import type { z } from "zod";

export type FieldErrors<T extends Record<string, unknown>> = Partial<
  Record<keyof T, string>
>;

export function extractFieldErrors<T extends Record<string, unknown>>(
  error: z.ZodError<T>,
): FieldErrors<T> {
  const fieldErrors: FieldErrors<T> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in fieldErrors)) {
      fieldErrors[field as keyof T] = issue.message;
    }
  }

  return fieldErrors;
}
