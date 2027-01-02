export type TransactionType = "expense" | "income";

/** Filtros do extrato. As datas são dias no formato AAAA-MM-DD. */
export type StatementQuery = {
  from: string;
  to: string;
  type?: TransactionType;
  categoryId?: string;
  page: number;
};

export const TYPE_PARAMS = { expense: "gasto", income: "ganho" } as const;

export function statementHref({ from, to, type, categoryId, page }: StatementQuery): string {
  const params = new URLSearchParams({ de: from, ate: to });
  if (type) params.set("tipo", TYPE_PARAMS[type]);
  if (categoryId) params.set("categoria", categoryId);
  if (page > 1) params.set("pagina", String(page));
  return `/extrato?${params}`;
}
