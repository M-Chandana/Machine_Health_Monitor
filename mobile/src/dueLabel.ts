const DAY_MS = 24 * 60 * 60 * 1000;

export const todayUtc = () => new Date().toISOString().slice(0, 10);

/** Describe a due date such as 2026-01-31. Both dates are plain UTC days. */
export function dueLabel(dueOn: string, today: string) {
  const days = Math.round((Date.parse(dueOn) - Date.parse(today)) / DAY_MS);
  if (days < -1) return { text: `Overdue by ${-days} days`, urgent: true };
  if (days === -1) return { text: 'Overdue by 1 day', urgent: true };
  if (days === 0) return { text: 'Due today', urgent: true };
  if (days === 1) return { text: 'Due tomorrow', urgent: false };
  return { text: `Due in ${days} days`, urgent: false };
}
