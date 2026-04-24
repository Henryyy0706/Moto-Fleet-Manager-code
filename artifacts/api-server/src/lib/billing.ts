/**
 * Compute the number of billable days between two dates (inclusive),
 * excluding Sundays.
 *
 * Both arguments are date-only strings (YYYY-MM-DD) or Date objects.
 * Returns 0 if `to` is strictly before `from`.
 */
export function billableDaysBetween(
  from: Date | string,
  to: Date | string,
): number {
  const fromDate = parseDateUtc(from);
  const toDate = parseDateUtc(to);

  if (toDate < fromDate) return 0;

  let count = 0;
  const cursor = new Date(fromDate);
  while (cursor <= toDate) {
    if (cursor.getUTCDay() !== 0) count++;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

export function parseDateUtc(d: Date | string): Date {
  if (typeof d === "string") {
    return new Date(`${d.slice(0, 10)}T00:00:00Z`);
  }
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}

export function todayUtcDateString(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
}

export function isSundayUtc(d: Date | string): boolean {
  return parseDateUtc(d).getUTCDay() === 0;
}

export function startOfMonthUtcString(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
}
