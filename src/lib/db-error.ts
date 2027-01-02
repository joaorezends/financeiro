import "server-only";

// A partir do PostgreSQL 18, `on delete restrict` usa um código próprio.
const CODES: unknown[] = ["23503", "23001"];

/** O Drizzle embrulha o erro do PostgreSQL em `cause`. */
export function isForeignKeyViolation(error: unknown, constraint: string): boolean {
  const cause = error instanceof Error ? error.cause : undefined;
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    CODES.includes(cause.code) &&
    "constraint" in cause &&
    cause.constraint === constraint
  );
}
