import { api, currentUser } from './api.mjs';
import { COLUMNS, applyEvent, esc, groupByColumn, movePatch, renderCard } from './board.mjs';
import { openDrawer } from './drawer.mjs';
import { createLive } from './live.mjs';

const state = { tasks: [], trash: [], users: [], query: '', showTrash: localStorage.getItem('squad.showTrash') === '1' };
const board = document.querySelector('#board');

async function load() {
  const [tasks, trash] = await Promise.all([api.tasks({ q: state.query }), state.showTrash ? api.tasks({ q: state.query, trash: '1' }) : []]);
  state.tasks = tasks;
  state.trash = trash;
  render();
}

function render() {
  const groups = groupByColumn(state.tasks);
  const columns = COLUMNS.map(column => `
    <section class="column" data-column="${column.id}">
      <h2>${column.title}<small>${groups[column.id].length}</small></h2>
      <div class="cards">${groups[column.id].map(task => renderCard(task)).join('')}</div>
    </section>`);
  if (state.showTrash) {
    columns.push(`
    <section class="column trash">
      <h2>回收站<small>${state.trash.length}</small></h2>
      <div class="cards">${state.trash.map(task => `<article class="card deleted" data-id="${esc(task.id)}"><h3>${esc(task.title)}</h3><footer><button class="restore">恢复</button></footer></article>`).join('')}</div>
    </section>`);
  }
  board.innerHTML = columns.join('');
  window.SortableLite.attach(board, { cards: '.column:not(.trash) .card', zones: '.column:not(.trash) .cards', onDrop: moveCard });
}

async function moveCard(id, zone) {
  const column = zone.closest('.column').dataset.column;
  const task = state.tasks.find(item => item.id === id);
  if (!task || task.status === column) return;
  state.tasks = state.tasks.map(item => (item.id === id ? { ...item, status: column } : item));
  render();
  try {
    await api.update(id, movePatch(task, column));
  } catch (error) {
    alert(error.message);
    await load();
  }
}

board.addEventListener('click', async event => {
  const card = event.target.closest('.card');
  if (!card) return;
  if (event.target.closest('.restore')) {
    await api.restore(card.dataset.id);
    return load();
  }
  if (!card.classList.contains('deleted')) await openDrawer(card.dataset.id, { users: state.users, onSaved: load });
});

let typing = 0;
document.querySelector('#search').addEventListener('input', event => {
  clearTimeout(typing);
  typing = setTimeout(() => { state.query = event.target.value.trim(); void load(); }, 250);
});

const trashToggle = document.querySelector('#show-trash');
trashToggle.checked = state.showTrash;
trashToggle.addEventListener('change', () => {
  state.showTrash = trashToggle.checked;
  localStorage.setItem('squad.showTrash', state.showTrash ? '1' : '0');
  void load();
});

document.querySelector('#new-task').addEventListener('submit', async event => {
  event.preventDefault();
  const input = event.target.elements.title;
  if (!input.value.trim()) return;
  await api.create({ title: input.value }).catch(error => alert(error.message));
  input.value = '';
});

const who = document.querySelector('#who');
state.users = await api.users();
who.innerHTML = state.users.map(user => `<option value="${user.id}" ${user.id === currentUser() ? 'selected' : ''}>${esc(user.name)}</option>`).join('');
who.addEventListener('change', () => localStorage.setItem('squad.user', who.value));

createLive({
  onEvent: event => {
    if (state.query) return void load();
    state.tasks = applyEvent(state.tasks, event);
    render();
  },
});
await load();
