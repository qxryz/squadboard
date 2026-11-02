// Test infrastructure: a board on a free port with its own data folder. Keep the signature stable; every test uses it.
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../server/index.mjs';

export async function board(t, { env = {} } = {}) {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'squadboard-test-'));
  const app = await startServer({ dataDir, env });
  t.after(async () => { await app.close(); await rm(dataDir, { recursive: true, force: true }); });
  const call = async (method, url, payload, { user = 'u1', headers = {} } = {}) => {
    const response = await fetch(app.url + url, {
      method,
      headers: { 'content-type': 'application/json', ...(user ? { 'x-squad-user': user } : {}), ...headers },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    const text = await response.text();
    let body = text;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    return { status: response.status, body, headers: response.headers };
  };
  return { ...app, dataDir, call };
}
