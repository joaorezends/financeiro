/** Limite de numeric(12,2): R$ 9.999.999.999,99 */
const MAX_INTEGER_DIGITS = 10;

const FORMAT = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/;

/**
 * Converte um valor no formato brasileiro ("1.234,5") no texto decimal que o
 * banco usa ("1234.50"), ou null se o formato for inválido.
 */
export function parseAmount(text: string): string | null {
  const match = FORMAT.exec(text.trim());
  if (!match) return null;
  const integer = match[1].replaceAll(".", "").replace(/^0+(?=\d)/, "");
  return `${integer}.${(match[2] ?? "").padEnd(2, "0")}`;
}

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Exibe um valor do banco, como "1234.50", na forma "R$ 1.234,50". */
export const formatAmount = (amount: string) =>
  // Como texto, o Intl formata o decimal exato, sem ponto flutuante.
  currency.format(amount as Intl.StringNumericLiteral);

/** Mensagem de erro do valor digitado, ou null se ele for aceito. */
export function describeAmountError(
  text: string,
  { allowZero = false }: { allowZero?: boolean } = {},
): string | null {
  const amount = parseAmount(text);
  if (amount === null) return "Informe um valor como 1.234,56";
  if (amount === "0.00" && !allowZero) return "O valor deve ser maior que zero";
  if (amount.length > MAX_INTEGER_DIGITS + ".00".length) return "O valor máximo é R$ 9.999.999.999,99";
  return null;
}
