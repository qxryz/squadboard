import test from 'node:test';
import assert from 'node:assert/strict';
import { board } from './helpers.mjs';

const search = async (call, q) => call('GET', `/api/tasks?q=${encodeURIComponent(q)}`);

test('search finds tasks by a word in the title, in any case', async t => {
  const { call } = await board(t);
  const { status, body } = await search(call, 'safari');
  assert.equal(status, 200);
  assert.ok(body.some(task => task.title === '登录页在 Safari 上样式错乱'));
  assert.ok(body.every(task => /safari/i.test(task.title + task.description)));
});

test('search for C++ finds the C++ task', async t => {
  const { call } = await board(t);
  const { status, body } = await search(call, 'C++');
  assert.equal(status, 200);
  assert.ok(body.some(task => task.title === '修复 C++ 编译警告'));
});
