import test from 'node:test';
import assert from 'node:assert/strict';

// The team is in Hong Kong / Shanghai; dates must not depend on where the code runs.
process.env.TZ = 'Asia/Hong_Kong';
const { toDueString, formatDue, isOverdue } = await import('../shared/dates.mjs');

test('a calendar day stays the same day', () => {
  assert.equal(toDueString(new Date(2026, 2, 1)), '2026-03-01');
  assert.equal(toDueString(new Date(2026, 2, 1, 23, 30)), '2026-03-01');
});

test('due dates read as the day they are', () => {
  const now = new Date(2026, 1, 10, 9);
  assert.equal(formatDue('2026-03-01', now), '3月1日');
  assert.equal(formatDue('2027-03-01', now), '2027年3月1日');
});

test('a task due today is not overdue until the day is over', () => {
  assert.equal(isOverdue('2026-03-01', new Date(2026, 2, 1, 9)), false, 'the morning of the due day');
  assert.equal(isOverdue('2026-03-01', new Date(2026, 2, 1, 23, 59)), false, 'late on the due day');
  assert.equal(isOverdue('2026-03-01', new Date(2026, 2, 2, 0, 1)), true, 'the next day');
});
