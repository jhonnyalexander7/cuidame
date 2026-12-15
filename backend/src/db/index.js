import path from 'node:path';
import { config } from '../config.js';
import { createPostgresStore } from './postgresStore.js';
import { createLocalJsonStore } from './localJsonStore.js';

export function createStore({ databaseUrl = config.databaseUrl, dataFilePath } = {}) {
  if (databaseUrl) {
    return createPostgresStore(databaseUrl);
  }
  const resolvedPath =
    dataFilePath === null
      ? null
      : dataFilePath || path.resolve(process.cwd(), '.data', 'db.json');
  return createLocalJsonStore(resolvedPath);
}
