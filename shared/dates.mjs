// Due dates are calendar days ("2026-03-01"), not moments in time. Used by the server (export) and the board.

const pad = number => String(number).padStart(2, '0');

/** The calendar day of a Date, as stored in a task's `due`. */
export function toDueString(date) {
  return date.toISOString().slice(0, 10);
}

/** "3月1日", or "2027年3月1日" when it is not this year. */
export function formatDue(due, now = new Date()) {
  if (!due) return '';
  const date = new Date(due);
  const sameYear = date.getFullYear() === now.getFullYear();
  return `${sameYear ? '' : `${date.getFullYear()}年`}${date.getMonth() + 1}月${date.getDate()}日`;
}

/** A task is overdue once its due day is over. */
export function isOverdue(due, now = new Date()) {
  if (!due) return false;
  return new Date(due) < now;
}

/** "2026-03-01 14:05", for timestamps (createdAt, updatedAt). */
export function formatTime(iso) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
