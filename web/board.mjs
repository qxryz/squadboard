// The board's logic, without the DOM: columns, what a drag sends, how live events change the list, card markup.
import { formatDue, isOverdue } from '../shared/dates.mjs';

export const COLUMNS = [
  { id: 'todo', title: '待办' },
  { id: 'doing', title: '进行中' },
  { id: 'review', title: '待审' },
  { id: 'done', title: '完成' },
];

export const esc = text => String(text ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** Tasks by column id, each column in the order the server sent. */
export function groupByColumn(tasks) {
  const groups = Object.fromEntries(COLUMNS.map(column => [column.id, []]));
  for (const task of tasks) groups[task.status]?.push(task);
  return groups;
}

/** The PATCH body that moves `task` to another column. */
export function movePatch(task, column) {
  return { column };
}

/** The task list after a live event from the server. */
export function applyEvent(tasks, event) {
  if (event.type === 'created' || event.type === 'restored') return [event.task, ...tasks];
  if (event.type === 'updated') return tasks.map(task => (task.id === event.task.id ? { ...task, ...event.task } : task));
  if (event.type === 'deleted') return tasks.filter(task => task.id !== event.task.id);
  return tasks;
}

/** One card on the board. */
export function renderCard(task, now = new Date()) {
  const due = task.due ? `<span class="due ${isOverdue(task.due, now) ? 'overdue' : ''}">${esc(formatDue(task.due, now))}</span>` : '';
  const comments = task.comments?.length ? `<span class="count" title="评论">${task.comments.length}</span>` : '';
  const files = task.attachments?.length ? `<span class="count files" title="附件">${task.attachments.length}</span>` : '';
  return `<article class="card" draggable="true" data-id="${esc(task.id)}">
    <h3>${esc(task.title)}</h3>
    <footer>${task.assigneeName ? `<span class="who">${esc(task.assigneeName)}</span>` : ''}${due}${comments}${files}</footer>
  </article>`;
}
