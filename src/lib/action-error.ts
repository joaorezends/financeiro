import { unstable_rethrow } from "next/navigation";
import { TOO_MANY_REQUESTS } from "./messages";

/** Texto para mostrar quando a chamada de uma Server Action falha no navegador. */
export function describeActionError(error: unknown, fallback: string): string {
  // Redirecionamentos e 404 chegam como exceção e pertencem ao Next.
  unstable_rethrow(error);
  return error instanceof Error && error.message === TOO_MANY_REQUESTS ? TOO_MANY_REQUESTS : fallback;
}
