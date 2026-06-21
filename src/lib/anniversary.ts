/** True when today (local) matches the anniversary month/day. */
export function isAnniversaryToday(anniversaryDate: string | null | undefined): boolean {
  if (!anniversaryDate) return false;
  const parts = anniversaryDate.slice(0, 10).split("-").map(Number);
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return false;
  const [, month, day] = parts;
  const now = new Date();
  return month === now.getMonth() + 1 && day === now.getDate();
}

/** Format YYYY-MM-DD for date input from ISO string. */
export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}
