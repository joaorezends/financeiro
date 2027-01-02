import { dayjs } from "@/lib/dayjs";

/** `month` no formato AAAA-MM. */
export const budgetsHref = (month: string) => `/orcamentos?mes=${month}`;

/** "2027-03" vira "março de 2027". */
export const formatMonth = (month: string) => dayjs(`${month}-01`).format("MMMM [de] YYYY");
