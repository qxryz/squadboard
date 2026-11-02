import { randomUUID } from 'node:crypto';
import { validateNew, validatePatch, STATUSES } from '../shared/validate.mjs';
import { matches } from '../shared/search.mjs';

export class NotFound extends Error {
  constructor(message = '找不到这个任务。') { super(message); this.status = 404; }
}

const now = () => new Date().toISOString();

/** Tasks and their comments. Deleting a task moves it to the trash (`deletedAt`); it can be restored. */
export function createTasks({ store, events }) {
  const byStatus = task => STATUSES.indexOf(task.status);

  async function list({ q, status, assignee, trash } = {}) {
    const db = await store.load();
    let tasks = db.tasks.filter(task => (trash ? Boolean(task.deletedAt) : !task.deletedAt));
    if (status) tasks = tasks.filter(task => task.status === status);
    if (assignee) tasks = tasks.filter(task => task.assignee === assignee);
    if (q) tasks = tasks.filter(task => matches(task, q));
    return tasks
      .map(task => ({
        ...task,
        assigneeName: db.users.find(user => user.id === task.assignee)?.name ?? null,
        comments: db.comments.filter(comment => comment.taskId === task.id),
      }))
      .sort((a, b) => byStatus(a) - byStatus(b) || new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  async function get(id) {
    const db = await store.load();
    const task = db.tasks.find(item => item.id === id);
    if (!task) throw new NotFound();
    return { ...task, comments: db.comments.filter(comment => comment.taskId === id) };
  }

  async function create(input, user) {
    const fields = validateNew(input);
    const task = await store.update(db => {
      const created = { id: randomUUID(), ...fields, attachments: [], createdBy: user, createdAt: now(), updatedAt: now(), deletedAt: null };
      db.tasks.push(created);
      return created;
    });
    events.emit({ type: 'created', task });
    return task;
  }

  async function update(id, input, user) {
    const fields = validatePatch(input);
    const task = await store.update(db => {
      const found = db.tasks.find(item => item.id === id && !item.deletedAt);
      if (!found) throw new NotFound();
      Object.assign(found, fields, { updatedBy: user, updatedAt: now() });
      return found;
    });
    events.emit({ type: 'updated', task });
    return task;
  }

  async function remove(id, user) {
    const task = await store.update(db => {
      const found = db.tasks.find(item => item.id === id && !item.deletedAt);
      if (!found) throw new NotFound();
      Object.assign(found, { deletedAt: now(), updatedBy: user, updatedAt: now() });
      return found;
    });
    events.emit({ type: 'deleted', task });
    return task;
  }

  async function restore(id, user) {
    const task = await store.update(db => {
      const found = db.tasks.find(item => item.id === id && item.deletedAt);
      if (!found) throw new NotFound('回收站里没有这个任务。');
      Object.assign(found, { deletedAt: null, updatedBy: user, updatedAt: now() });
      return found;
    });
    events.emit({ type: 'restored', task });
    return task;
  }

  async function comment(id, body, user) {
    if (typeof body !== 'string' || !body.trim()) throw Object.assign(new Error('评论不能为空。'), { status: 400 });
    return store.update(db => {
      if (!db.tasks.some(item => item.id === id && !item.deletedAt)) throw new NotFound();
      const created = { id: randomUUID(), taskId: id, author: user, body: body.trim(), createdAt: now() };
      db.comments.push(created);
      return created;
    });
  }

  return { list, get, create, update, remove, restore, comment };
}
