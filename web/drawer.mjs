// The task drawer: opens from a card, edits the task, shows and adds comments.
import { api } from './api.mjs';
import { COLUMNS, esc } from './board.mjs';
import { toDueString, formatTime } from '../shared/dates.mjs';

const drawer = () => document.querySelector('#drawer');

/** The `due` to store for the value of a date input ("2026-03-01", or "" when cleared). */
export function dueFromInput(value) {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return toDueString(new Date(year, month - 1, day));
}

export function closeDrawer() {
  drawer().hidden = true;
  drawer().innerHTML = '';
}

export async function openDrawer(id, { users, onSaved }) {
  const task = await api.task(id);
  const node = drawer();
  node.hidden = false;
  node.innerHTML = `
    <header>
      <input class="title" name="title" value="${esc(task.title)}" aria-label="标题">
      <button class="icon close" title="关闭" aria-label="关闭">×</button>
    </header>
    <div class="fields">
      <label>状态<select name="status">${COLUMNS.map(column => `<option value="${column.id}" ${column.id === task.status ? 'selected' : ''}>${column.title}</option>`).join('')}</select></label>
      <label>负责人<select name="assignee"><option value="">无</option>${users.map(user => `<option value="${user.id}" ${user.id === task.assignee ? 'selected' : ''}>${esc(user.name)}</option>`).join('')}</select></label>
      <label>截止<input type="date" name="due" value="${task.due ?? ''}"></label>
    </div>
    <textarea name="description" rows="8" placeholder="描述">${esc(task.description)}</textarea>
    ${task.attachments?.length ? `<ul class="attachments">${task.attachments.map(file => `<li><a href="/api/files/${encodeURIComponent(file.name)}" target="_blank">${esc(file.name)}</a></li>`).join('')}</ul>` : ''}
    <section class="comments">
      <h4>评论 ${task.comments.length}</h4>
      ${task.comments.map(comment => `<p><b>${esc(users.find(user => user.id === comment.author)?.name ?? comment.author)}</b> <time>${formatTime(comment.createdAt)}</time><br>${esc(comment.body)}</p>`).join('')}
      <form class="add-comment"><input name="comment" placeholder="写评论，回车发送"></form>
    </section>
    <footer class="actions">
      <span class="message" role="status"></span>
      <button class="danger delete">移到回收站</button>
      <button class="secondary close">取消</button>
      <button class="primary save">保存修改</button>
    </footer>`;

  const field = name => node.querySelector(`[name="${name}"]`);
  const say = text => { node.querySelector('.message').textContent = text; };
  for (const button of node.querySelectorAll('.close')) button.onclick = closeDrawer;
  node.querySelector('.save').onclick = async () => {
    try {
      await api.update(id, {
        title: field('title').value,
        description: field('description').value,
        status: field('status').value,
        assignee: field('assignee').value || null,
        due: dueFromInput(field('due').value),
      });
      onSaved?.();
      closeDrawer();
    } catch (error) {
      say(error.message);
    }
  };
  node.querySelector('.delete').onclick = async () => {
    await api.remove(id).catch(error => say(error.message));
    onSaved?.();
    closeDrawer();
  };
  node.querySelector('.add-comment').onsubmit = async event => {
    event.preventDefault();
    const text = field('comment').value;
    if (!text.trim()) return;
    await api.comment(id, text).catch(error => say(error.message));
    await openDrawer(id, { users, onSaved });
  };
}
