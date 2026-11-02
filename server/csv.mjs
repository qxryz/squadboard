// The board as a CSV file for spreadsheets (导出 CSV).

const COLUMNS = [
  ['标题', task => task.title],
  ['状态', task => ({ todo: '待办', doing: '进行中', review: '待审', done: '完成' })[task.status] ?? task.status],
  ['负责人', task => task.assigneeName ?? ''],
  ['截止', task => task.due ?? ''],
  ['描述', task => task.description ?? ''],
];

/** One CSV field: quoted when it holds a comma, a quote or a line break. */
function field(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(tasks) {
  const lines = [COLUMNS.map(([name]) => field(name)).join(',')];
  for (const task of tasks) lines.push(COLUMNS.map(([, value]) => field(value(task))).join(','));
  // A byte order mark so Excel reads the file as UTF-8.
  return `﻿${lines.join('\r\n')}\r\n`;
}
