/**
 * Shared PostgreSQL connection configuration and lifecycle helpers.
 *
 * Usage (ESM):
 *   import { Client } from 'pg';
 *   import { createPgConfig, withPgClient } from '../../shared/pg-connection.js';
 *
 *   // Option 1: Full lifecycle management
 *   await withPgClient(new Client(createPgConfig('mydb')), async (client) => {
 *     const res = await client.query('SELECT 1');
 *   });
 *
 *   // Option 2: Just the config
 *   const client = new Client(createPgConfig('mydb'));
 */

export const PG_DEFAULTS = {
  host: 'localhost',
  user: 'hyfuser',
  password: 'hyfpassword',
  port: 5432,
};

export function createPgConfig(database) {
  return { ...PG_DEFAULTS, database };
}

export async function withPgClient(client, fn) {
  try {
    await client.connect();
    console.log('Connected to PostgreSQL database!');
    return await fn(client);
  } finally {
    await client.end();
  }
}
