/* Dates are stored as YYYY-MM-DD. The shape alone is not enough: 2026-02-30 and 2026-99-99 look right
   but are not days. Shared by the admin screens and the API. */
export function isValidCalendarDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ""));
  if (!m) return false;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1) return false;
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate(); /* day 0 of the next month = last day of this one */
  return d <= days;
}
