import test from 'node:test';
import assert from 'node:assert/strict';
import { board } from './helpers.mjs';

test('a fresh board starts from the seed data', async t => {
  const { call } = await board(t);
  const { status, body } = await call('GET', '/api/tasks');
  assert.equal(status, 200);
  assert.equal(body.length, 58, 'the two deleted seed tasks are not listed');
  assert.ok(body.every(task => typeof task.title === 'string'));
  const users = (await call('GET', '/api/users')).body;
  assert.deepEqual(users.map(user => user.id), ['u1', 'u2', 'u3', 'u4']);
});

test('create, read, update, delete and restore a task', async t => {
  const { call } = await board(t);
  const created = await call('POST', '/api/tasks', { title: '  写周报  ' });
  assert.equal(created.status, 201);
  assert.equal(created.body.title, '写周报');
  assert.equal(created.body.status, 'todo');
  const id = created.body.id;
  const updated = await call('PATCH', `/api/tasks/${id}`, { title: '写周报（本周）', assignee: 'u2' });
  assert.equal(updated.status, 200);
  assert.equal((await call('GET', `/api/tasks/${id}`)).body.title, '写周报（本周）');
  assert.equal((await call('DELETE', `/api/tasks/${id}`)).status, 200);
  assert.ok(!(await call('GET', '/api/tasks')).body.some(task => task.id === id), 'gone from the board');
  assert.ok((await call('GET', '/api/tasks?trash=1')).body.some(task => task.id === id), 'in the trash');
  assert.equal((await call('POST', `/api/tasks/${id}/restore`)).status, 200);
  assert.ok((await call('GET', '/api/tasks')).body.some(task => task.id === id), 'back on the board');
});

test('changes need to say who makes them', async t => {
  const { call } = await board(t);
  assert.equal((await call('POST', '/api/tasks', { title: 'x' }, { user: null })).status, 401);
});

test('bad input is refused with a message', async t => {
  const { call } = await board(t);
  assert.equal((await call('POST', '/api/tasks', { title: '' })).status, 400);
  assert.equal((await call('POST', '/api/tasks', { title: 'x', status: 'later' })).status, 400);
  const id = (await call('GET', '/api/tasks')).body[0].id;
  assert.equal((await call('PATCH', `/api/tasks/${id}`, { due: '3/1' })).status, 400);
});

test('comments are added to a task and listed with it', async t => {
  const { call } = await board(t);
  const id = (await call('POST', '/api/tasks', { title: '有评论的任务' })).body.id;
  assert.equal((await call('POST', `/api/tasks/${id}/comments`, { body: '我来' })).status, 201);
  const task = (await call('GET', `/api/tasks/${id}`)).body;
  assert.deepEqual(task.comments.map(comment => comment.body), ['我来']);
});

test('the board page and its modules are served, nothing else', async t => {
  const { call } = await board(t);
  assert.equal((await call('GET', '/')).status, 200);
  assert.equal((await call('GET', '/web/app.mjs')).status, 200);
  assert.equal((await call('GET', '/shared/dates.mjs')).status, 200);
  assert.equal((await call('GET', '/server/index.mjs')).status, 404);
  assert.equal((await call('GET', '/package.json')).status, 404);
});
