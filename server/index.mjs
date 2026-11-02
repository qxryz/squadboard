import http from 'node:http';
import { createReadStream, promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from './store.mjs';
import { createEvents } from './events.mjs';
import { createTasks } from './tasks.mjs';
import { createFiles } from './files.mjs';
import { toCsv } from './csv.mjs';
import { loadEnv } from './env.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATIC = { '/': 'web/index.html' };
const PUBLIC = ['web', 'shared', 'vendor'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

const json = (response, status, value) => {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
};

async function body(request) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 1_000_000) throw Object.assign(new Error('请求体太大。'), { status: 413 });
  }
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw Object.assign(new Error('请求体不是合法的 JSON。'), { status: 400 }); }
}

/** Static files: the board and the modules it imports, nothing outside those folders. */
async function serveStatic(pathname, response) {
  const relative = STATIC[pathname] ?? pathname.slice(1);
  const file = path.resolve(ROOT, relative);
  if (!PUBLIC.some(folder => file.startsWith(path.join(ROOT, folder) + path.sep))) return false;
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) return false;
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
  return true;
}

/** Copies the seed data in on the first start. */
async function ensureData(dataDir) {
  const target = path.join(dataDir, 'db.json');
  if (await fs.stat(target).catch(() => null)) return;
  await fs.mkdir(path.join(dataDir, 'uploads'), { recursive: true });
  await fs.copyFile(path.join(ROOT, 'data', 'seed.json'), target);
  for (const name of await fs.readdir(path.join(ROOT, 'data', 'seed-uploads')).catch(() => [])) {
    await fs.copyFile(path.join(ROOT, 'data', 'seed-uploads', name), path.join(dataDir, 'uploads', name));
  }
}

/**
 * Starts the board on `port` (0: any free port). Tests and `npm run dev` both use this; `env` is read once.
 * Returns `{ url, server, close }`.
 */
export async function startServer({ dataDir = path.join(ROOT, 'data', 'local'), port = 0, host = '127.0.0.1', env = loadEnv(path.join(ROOT, '.env')) } = {}) {
  await ensureData(dataDir);
  const store = createStore(dataDir);
  const events = createEvents();
  const tasks = createTasks({ store, events });
  const files = createFiles(dataDir);

  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const user = request.headers['x-squad-user'];
    try {
      if (!url.pathname.startsWith('/api/')) {
        if (request.method === 'GET' && await serveStatic(url.pathname, response)) return;
        return json(response, 404, { error: '没有这个页面。' });
      }
      const route = `${request.method} ${url.pathname.replace(/\/[0-9a-f-]{36}(?=\/|$)/, '/:id')}`;
      const id = /\/([0-9a-f-]{36})(?=\/|$)/.exec(url.pathname)?.[1];
      if (request.method !== 'GET' && !user) return json(response, 401, { error: '缺少 x-squad-user。' });

      if (route === 'GET /api/events') return events.subscribe(request, response);
      if (route === 'GET /api/users') return json(response, 200, (await store.load()).users);
      if (route === 'GET /api/tasks') {
        const query = Object.fromEntries(url.searchParams);
        return json(response, 200, await tasks.list({ ...query, trash: query.trash === '1' }));
      }
      if (route === 'POST /api/tasks') return json(response, 201, await tasks.create(await body(request), user));
      if (route === 'GET /api/tasks/:id') return json(response, 200, await tasks.get(id));
      if (route === 'PATCH /api/tasks/:id') return json(response, 200, await tasks.update(id, await body(request), user));
      if (route === 'DELETE /api/tasks/:id') return json(response, 200, await tasks.remove(id, user));
      if (route === 'POST /api/tasks/:id/restore') return json(response, 200, await tasks.restore(id, user));
      if (route === 'POST /api/tasks/:id/comments') return json(response, 201, await tasks.comment(id, (await body(request)).body, user));
      if (route === 'GET /api/export.csv') {
        response.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="squadboard.csv"' });
        return response.end(toCsv(await tasks.list()));
      }
      if (request.method === 'GET' && url.pathname.startsWith('/api/files/')) return files.send(url.pathname.slice('/api/files/'.length), response);
      // Wipes the board back to the seed data. Only with the admin token from .env.
      if (route === 'POST /api/admin/reset') {
        if (!env.SQUAD_ADMIN_TOKEN || request.headers.authorization !== `Bearer ${env.SQUAD_ADMIN_TOKEN}`) return json(response, 403, { error: '没有权限。' });
        await fs.rm(path.join(dataDir, 'db.json'), { force: true });
        await ensureData(dataDir);
        return json(response, 200, { ok: true });
      }
      return json(response, 404, { error: '没有这个接口。' });
    } catch (error) {
      if (!response.headersSent) json(response, error.status ?? 500, { error: error.status ? error.message : '服务器出错了。' });
      if (!error.status) console.error(error);
    }
  });

  await new Promise(resolve => server.listen(port, host, resolve));
  const { port: actual } = server.address();
  return {
    url: `http://${host}:${actual}`,
    server,
    async close() {
      events.close();
      await new Promise(resolve => server.close(resolve));
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4310;
  const { url } = await startServer({ port });
  console.log(`小队看板：${url}`);
}
