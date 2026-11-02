import { promises as fs } from 'node:fs';
import path from 'node:path';

const EMPTY = () => ({ tasks: [], comments: [], users: [] });

/** All data in one JSON file, `<dataDir>/db.json`. */
export function createStore(dataDir) {
  const file = path.join(dataDir, 'db.json');

  async function load() {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return EMPTY();
      throw error;
    }
  }

  async function save(db) {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(file, JSON.stringify(db, null, 2));
  }

  /** Reads the data, lets `change` modify it, writes it back; returns what `change` returned. */
  async function update(change) {
    const db = await load();
    const result = await change(db);
    await save(db);
    return result;
  }

  return { file, load, save, update };
}
