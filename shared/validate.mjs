// Task fields the API accepts. Shared by the server and the board, so both agree on what a task looks like.

export const STATUSES = ['todo', 'doing', 'review', 'done'];

const FIELDS = {
  title: value => typeof value === 'string' && value.trim().length > 0 && value.length <= 200,
  description: value => typeof value === 'string' && value.length <= 20000,
  status: value => STATUSES.includes(value),
  assignee: value => value === null || (typeof value === 'string' && /^u\d+$/.test(value)),
  due: value => value === null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)),
};

export class ValidationError extends Error {
  constructor(message) { super(message); this.status = 400; }
}

/** The fields of `input` that a task may have, checked. */
export function pickFields(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ValidationError('请求体应为对象。');
  const out = {};
  for (const [key, check] of Object.entries(FIELDS)) {
    if (!(key in input)) continue;
    if (!check(input[key])) throw new ValidationError(`字段 ${key} 不合法。`);
    out[key] = key === 'title' ? input[key].trim() : input[key];
  }
  return out;
}

export function validateNew(input) {
  const task = pickFields(input);
  if (!task.title) throw new ValidationError('任务需要标题。');
  return { description: '', status: 'todo', assignee: null, due: null, ...task };
}

export function validatePatch(input) {
  return pickFields(input);
}
