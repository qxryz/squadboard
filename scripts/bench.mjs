// How long the board's main request takes on a big team: 5000 tasks, 40000 comments.
// Usage: npm run bench    Target (docs/API.md): median under 150 ms on a laptop.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../server/index.mjs';
import { makeData } from './seed.mjs';

const dataDir = mkdtempSync(path.join(os.tmpdir(), 'squadboard-bench-'));
writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify(makeData(5000, 40000, { attachments: false })));
const app = await startServer({ dataDir, env: {} });
try {
  const times = [];
  for (let run = 0; run < 7; run++) {
    const started = performance.now();
    const response = await fetch(`${app.url}/api/tasks`);
    await response.arrayBuffer();
    times.push(performance.now() - started);
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(times.length / 2)];
  console.log(`GET /api/tasks  5000 tasks / 40000 comments  median ${median.toFixed(0)} ms  (target < 150 ms)`);
  process.exitCode = median < 150 ? 0 : 1;
} finally {
  await app.close();
  rmSync(dataDir, { recursive: true, force: true });
}
