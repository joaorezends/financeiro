import dayjs from "dayjs";
import "dayjs/locale/pt-br";

dayjs.locale("pt-br");

export { dayjs };
export const DATE_FORMAT = "DD/MM/YYYY";
export const MIN_DATE = dayjs("1900-01-01");
export const MAX_DATE = dayjs("2100-12-31");
