import { readFileSync } from 'node:fs';

/** KEY=value lines of a .env file; variables already set in the environment win. */
export function loadEnv(file, env = process.env) {
  let text = '';
  try { text = readFileSync(file, 'utf8'); } catch { return env; }
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !line.trimStart().startsWith('#')) values[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return { ...values, ...env };
}
