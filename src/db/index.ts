import fs from 'fs';
import path from 'path';
import { PgDialect } from 'drizzle-orm/pg-core';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  // eslint-disable-next-line no-var
  var _postgresPool: any | undefined;
  // eslint-disable-next-line no-var
  var _appDb: any | undefined;
}

const dialect = new PgDialect();

// Helper to convert snake_case to camelCase
function toCamel(s: string): string {
  return s.replace(/_([a-z0-9])/g, (_, l) => l.toUpperCase());
}

// Helper to convert camelCase to snake_case
function toSnake(s: string): string {
  return s.replace(/[A-Z]/g, (l) => '_' + l.toLowerCase());
}

function getVal(row: any, colName: string): any {
  if (!row) return undefined;
  const camel = toCamel(colName);
  const snake = toSnake(colName);
  if (row[camel] !== undefined) return row[camel];
  if (row[snake] !== undefined) return row[snake];
  if (row[colName] !== undefined) return row[colName];
  return undefined;
}

function normalizeRow(row: any): any {
  if (!row || typeof row !== 'object') return row;
  const normalized: any = {};
  // First pass: snake_case keys
  for (const [k, v] of Object.entries(row)) {
    if (k.includes('_')) {
      const camel = toCamel(k);
      const snake = toSnake(k);
      normalized[camel] = v;
      normalized[snake] = v;
    }
  }
  // Second pass: camelCase keys take priority
  for (const [k, v] of Object.entries(row)) {
    if (!k.includes('_')) {
      const camel = toCamel(k);
      const snake = toSnake(k);
      normalized[camel] = v;
      normalized[snake] = v;
    }
  }
  return normalized;
}

function evalCondition(cond: any, row: any): boolean {
  if (!cond) return true;
  try {
    const { sql: sqlStr, params } = dialect.sqlToQuery(cond);
    let replaced = sqlStr.replace(/(?:\"[a-zA-Z0-9_]+\"\.)?\"([a-zA-Z0-9_]+)\"/g, (_, colName) => {
      const val = getVal(row, colName);
      return JSON.stringify(val ?? null);
    });

    for (let i = params.length - 1; i >= 0; i--) {
      replaced = replaced.replaceAll('$' + (i + 1), JSON.stringify(params[i]));
    }

    replaced = replaced.replace(/(\[[^\]]*\]|\"[^\"]*\"|[0-9]+|null)\s+in\s*\(([^)]+)\)/gi, '([$2].includes($1))');
    replaced = replaced.replace(/(\"[^\"]*\")\s+ilike\s+(\"[^\"]*\")/gi, (_, left, right) => {
      let pat = JSON.parse(right).toLowerCase();
      if (pat.startsWith('%')) pat = pat.slice(1);
      if (pat.endsWith('%')) pat = pat.slice(0, -1);
      return '(String(' + left + ').toLowerCase().includes(' + JSON.stringify(pat) + '))';
    });
    replaced = replaced.replace(/\s+IS\s+NULL/gi, ' === null');
    replaced = replaced.replace(/\s+IS\s+NOT\s+NULL/gi, ' !== null');
    replaced = replaced.replace(/(\s+|^)=/g, '$1===');
    replaced = replaced.replace(/\s+and\s+/gi, ' && ');
    replaced = replaced.replace(/\s+or\s+/gi, ' || ');

    // eslint-disable-next-line no-new-func
    return !!(new Function('return (' + replaced + ')')());
  } catch {
    return true;
  }
}

function extractOrderBy(orderItem: any): { col: string; direction: 'asc' | 'desc' } {
  if (orderItem?.queryChunks) {
    const isDesc = orderItem.queryChunks.some((c: any) =>
      c?.constructor?.name === 'StringChunk' && c.value?.join('').toLowerCase().includes('desc')
    );
    const colChunk = orderItem.queryChunks.find((c: any) => c?.name && c?.table);
    const col = colChunk?.name || 'id';
    return { col, direction: isDesc ? 'desc' : 'asc' };
  }
  const col = orderItem?.name || 'id';
  return { col, direction: 'asc' };
}

function getTableName(table: any): string {
  return (table as any)?.[Symbol.for('drizzle:Name')] || (table as any)?._?.name || (table as any)?.name || 'unknown';
}

// In-Memory storage with JSON file persistence
const DB_STORE_PATH = path.resolve(process.cwd(), 'uploads', '.db.json');

function createMockDatabase() {
  const stores = new Map<string, any[]>();
  const nextIds = new Map<string, number>();

  // Load from disk if exists
  try {
    if (fs.existsSync(DB_STORE_PATH)) {
      const content = fs.readFileSync(DB_STORE_PATH, 'utf-8');
      const data = JSON.parse(content);
      for (const [table, rows] of Object.entries(data.stores || {})) {
        stores.set(table, (rows as any[]).map(normalizeRow));
      }
      for (const [table, id] of Object.entries(data.nextIds || {})) {
        nextIds.set(table, id as number);
      }
    }
  } catch (err) {
    console.warn('[AI Studio] Could not load persisted mock DB, using empty memory store:', err);
  }

  function saveToDisk() {
    try {
      const data: any = { stores: {}, nextIds: {} };
      for (const [table, rows] of stores.entries()) {
        data.stores[table] = rows;
      }
      for (const [table, id] of nextIds.entries()) {
        data.nextIds[table] = id;
      }
      const dir = path.dirname(DB_STORE_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(DB_STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Ignore disk write failure in constrained environments
    }
  }

  return {
    select(fields?: any) {
      let _table: any;
      let _cond: any;
      const _orderItems: any[] = [];
      let _limit: number | undefined;
      let _offset: number | undefined;

      const builder = {
        from(table: any) {
          _table = table;
          return builder;
        },
        where(cond: any) {
          _cond = cond;
          return builder;
        },
        orderBy(...items: any[]) {
          _orderItems.push(...items);
          return builder;
        },
        limit(n: number) {
          _limit = n;
          return builder;
        },
        offset(n: number) {
          _offset = n;
          return builder;
        },
        then(onFulfilled?: any, onRejected?: any) {
          const tName = getTableName(_table);
          let rows = [...(stores.get(tName) || [])];
          if (_cond) {
            rows = rows.filter((r) => evalCondition(_cond, r));
          }
          if (_orderItems.length > 0) {
            for (const item of _orderItems) {
              const { col, direction } = extractOrderBy(item);
              rows.sort((a, b) => {
                const valA = getVal(a, col);
                const valB = getVal(b, col);
                if (valA === valB) return 0;
                if (valA === null || valA === undefined) return 1;
                if (valB === null || valB === undefined) return -1;
                const cmp = valA < valB ? -1 : 1;
                return direction === 'desc' ? -cmp : cmp;
              });
            }
          }
          if (_offset !== undefined) {
            rows = rows.slice(_offset);
          }
          if (_limit !== undefined) {
            rows = rows.slice(0, _limit);
          }
          if (fields && typeof fields === 'object' && 'count' in fields) {
            const countRes = [{ count: rows.length }];
            return Promise.resolve(countRes).then(onFulfilled, onRejected);
          }
          return Promise.resolve(rows.map((r) => ({ ...r }))).then(onFulfilled, onRejected);
        },
      };
      return builder;
    },

    insert(table: any) {
      let _values: any;
      const tName = getTableName(table);
      if (!stores.has(tName)) stores.set(tName, []);
      if (!nextIds.has(tName)) nextIds.set(tName, 1);

      const builder = {
        values(v: any) {
          _values = v;
          return builder;
        },
        returning() {
          return builder;
        },
        onConflictDoNothing() {
          return builder;
        },
        then(onFulfilled?: any, onRejected?: any) {
          const arr = Array.isArray(_values) ? _values : [_values];
          const list = stores.get(tName)!;
          const inserted: any[] = [];

          for (const item of arr) {
            let id = item.id;
            if (id === undefined) {
              id = nextIds.get(tName)!;
              nextIds.set(tName, id + 1);
            } else if (typeof id === 'number' && id >= nextIds.get(tName)!) {
              nextIds.set(tName, id + 1);
            }
            const normalized = normalizeRow({
              ...item,
              id,
              createdAt: item.createdAt || new Date(),
              updatedAt: item.updatedAt || new Date(),
            });
            list.push(normalized);
            inserted.push(normalized);
          }
          saveToDisk();
          return Promise.resolve(inserted).then(onFulfilled, onRejected);
        },
      };
      return builder;
    },

    update(table: any) {
      let _set: any;
      let _cond: any;
      const tName = getTableName(table);

      const builder = {
        set(s: any) {
          _set = s;
          return builder;
        },
        where(cond: any) {
          _cond = cond;
          return builder;
        },
        returning() {
          return builder;
        },
        then(onFulfilled?: any, onRejected?: any) {
          const list = stores.get(tName) || [];
          const updated: any[] = [];
          for (let i = 0; i < list.length; i++) {
            if (evalCondition(_cond, list[i])) {
              const current = { ...list[i] };
              if (_set && typeof _set === 'object') {
                for (const [k, v] of Object.entries(_set)) {
                  const camel = toCamel(k);
                  const snake = toSnake(k);
                  current[k] = v;
                  current[camel] = v;
                  current[snake] = v;
                }
              }
              current.updatedAt = new Date();
              current.updated_at = current.updatedAt;
              list[i] = current;
              updated.push(current);
            }
          }
          saveToDisk();
          return Promise.resolve(updated).then(onFulfilled, onRejected);
        },
      };
      return builder;
    },

    delete(table: any) {
      let _cond: any;
      const tName = getTableName(table);

      const builder = {
        where(cond: any) {
          _cond = cond;
          return builder;
        },
        then(onFulfilled?: any, onRejected?: any) {
          const list = stores.get(tName) || [];
          const remaining: any[] = [];
          for (const row of list) {
            if (!evalCondition(_cond, row)) {
              remaining.push(row);
            }
          }
          stores.set(tName, remaining);
          saveToDisk();
          return Promise.resolve(remaining).then(onFulfilled, onRejected);
        },
      };
      return builder;
    },
  };
}

export const createPool = (): any => {
  if (process.env.SQL_HOST || process.env.DATABASE_URL) {
    if (!global._postgresPool) {
      try {
        global._postgresPool = new Pool({
          host: process.env.SQL_HOST,
          user: process.env.SQL_USER,
          password: process.env.SQL_PASSWORD,
          database: process.env.SQL_DB_NAME,
          connectionString: process.env.DATABASE_URL,
          max: 10,
          connectionTimeoutMillis: 5000,
        });
        global._postgresPool.on('error', (err: any) => {
          console.error('[PostgreSQL] Idle SQL client error:', err);
        });
      } catch (e) {
        console.warn('[AI Studio] PostgreSQL pool initialization failed, using mock pool:', e);
      }
    }
    if (global._postgresPool) return global._postgresPool;
  }

  // Mock pool stub
  return {
    query: async () => ({ rows: [] }),
    connect: async () => ({
      query: async () => ({ rows: [] }),
      release: () => {},
    }),
    on: () => {},
    end: async () => {},
  };
};

export const pool = createPool();

export const getDb = (): NodePgDatabase<typeof schema> => {
  if (!global._appDb) {
    if (process.env.SQL_HOST || process.env.DATABASE_URL) {
      try {
        global._appDb = drizzle(pool, { schema });
        return global._appDb;
      } catch (err) {
        console.warn('[AI Studio] Real Drizzle connection failed, falling back to mock database:', err);
      }
    }
    console.log('[AI Studio] Using in-memory mock database with file persistence');
    global._appDb = createMockDatabase() as any;
  }
  return global._appDb as NodePgDatabase<typeof schema>;
};

export const db: NodePgDatabase<typeof schema> = getDb();

