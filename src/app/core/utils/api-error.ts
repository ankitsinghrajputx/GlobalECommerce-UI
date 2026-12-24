/** Pulls the user-facing message out of an API error (the gateway returns both camel- and PascalCase). */
export function apiErrorMessage(error: any, fallback: string): string {
  return (
    error?.error?.errors?.[0] ||
    error?.error?.Errors?.[0] ||
    error?.error?.message ||
    error?.error?.Message ||
    fallback
  );
}
