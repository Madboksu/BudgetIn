export type ClassValue = string | false | null | undefined;

export function cn(...classes: readonly ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
