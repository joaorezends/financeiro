import { expect, test } from "vitest";
import { describeAmountError, formatAmount, parseAmount } from "./money";

test.each([
  ["3,50", "3.50"],
  ["45", "45.00"],
  ["45,9", "45.90"],
  ["0,01", "0.01"],
  ["007,10", "7.10"],
  ["1.234", "1234.00"],
  ["1234567,89", "1234567.89"],
  ["1.234.567,89", "1234567.89"],
  [" 10,00 ", "10.00"],
  ["9.999.999.999,99", "9999999999.99"],
])("%s vira %s", (text, amount) => {
  expect(parseAmount(text)).toBe(amount);
  expect(describeAmountError(text)).toBeNull();
});

test.each(["", "abc", "-5", "1,999", "45.90", "1.23", "12.34,5", "1,", ",5", "1e3", "R$ 5", "0", "0,00", "000", "10.000.000.000", "9".repeat(30)])(
  "recusa %j",
  (text) => expect(describeAmountError(text)).not.toBeNull(),
);

test("exibe em reais", () => {
  const format = (amount: string) => formatAmount(amount).replace(/\s/g, " ");
  expect(format("3.50")).toBe("R$ 3,50");
  expect(format("9999999999.99")).toBe("R$ 9.999.999.999,99");
});

test("aceita zero somente quando permitido", () => {
  expect(describeAmountError("0,00")).toBe("O valor deve ser maior que zero");
  expect(describeAmountError("0,00", { allowZero: true })).toBeNull();
  expect(describeAmountError("-1", { allowZero: true })).not.toBeNull();
});
