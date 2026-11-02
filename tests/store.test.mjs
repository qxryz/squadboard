import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../server/store.mjs';

test('the store reads what it wrote, and starts empty', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'squadboard-store-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = createStore(dir);
  assert.deepEqual(await store.load(), { tasks: [], comments: [], users: [] });
  await store.update(db => { db.users.push({ id: 'u1', name: '林晓' }); });
  assert.deepEqual((await store.load()).users, [{ id: 'u1', name: '林晓' }]);
  assert.ok(JSON.parse(await readFile(store.file, 'utf8')));
});
