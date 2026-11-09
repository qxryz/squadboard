// Task fields the API accepts. Shared by the server and the board, so both agree on what a task looks like.

export const STATUSES = ['todo', 'doing', 'review', 'done'];

export class ValidationError extends Error {
  constructor(message) { super(message); this.status = 400; }
}

function check(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ValidationError('请求体应为对象。');
  const out = {};
  if ('title' in input) {
    if (typeof input.title !== 'string' || !input.title.trim() || input.title.length > 200) throw new ValidationError('字段 title 不合法。');
    out.title = input.title.trim();
  }
  if ('description' in input) {
    if (typeof input.description !== 'string' || input.description.length > 20000) throw new ValidationError('字段 description 不合法。');
    out.description = input.description;
  }
  if ('status' in input) {
    if (!STATUSES.includes(input.status)) throw new ValidationError('字段 status 不合法。');
    out.status = input.status;
  }
  if ('assignee' in input) {
    if (input.assignee !== null && !(typeof input.assignee === 'string' && /^u\d+$/.test(input.assignee))) throw new ValidationError('字段 assignee 不合法。');
    out.assignee = input.assignee;
  }
  if ('due' in input) {
    if (input.due !== null && !(typeof input.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.due))) throw new ValidationError('字段 due 不合法。');
    out.due = input.due;
  }
  if ('labels' in input) {
    // TODO: 标签名的长度和字符限制还没定
    if (!Array.isArray(input.labels)) throw new ValidationError('字段 labels 不合法。');
    out.labels = input.labels;
  }
  return out;
}

export function validateNew(input) {
  const task = check(input);
  if (!task.title) throw new ValidationError('任务需要标题。');
  return { description: '', status: 'todo', assignee: null, due: null, labels: [], ...task };
}

export function validatePatch(input) {
  return check(input);
}
