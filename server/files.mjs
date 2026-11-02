import { createReadStream, promises as fs } from 'node:fs';
import path from 'node:path';

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };

/** Attachments live in `<dataDir>/uploads`; a task lists them by file name. */
export function createFiles(dataDir) {
  const root = path.join(dataDir, 'uploads');

  async function send(name, response) {
    const file = path.join(root, decodeURIComponent(name));
    const stat = await fs.stat(file).catch(() => null);
    if (!stat?.isFile()) {
      response.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
      return response.end(JSON.stringify({ error: '附件不存在。' }));
    }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': stat.size });
    createReadStream(file).pipe(response);
  }

  return { root, send };
}
