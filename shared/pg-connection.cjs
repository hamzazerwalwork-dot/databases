/**
 * Shared PostgreSQL connection configuration and lifecycle helpers.
 *
 * Usage (CommonJS):
 *   const { Pool } = require('pg');
 *   const { createPgConfig, withPgClient } = require('../../shared/pg-connection.cjs');
 *
 *   // Full lifecycle management
 *   const pool = new Pool(createPgConfig('mydb'));
 *   // ... use pool ...
 *   await pool.end();
 */

const PG_DEFAULTS = {
  host: 'localhost',
  user: 'hyfuser',
  password: 'hyfpassword',
  port: 5432,
};

function createPgConfig(database) {
  return { ...PG_DEFAULTS, database };
}

async function withPgClient(client, fn) {
  try {
    await client.connect();
    console.log('Connected to PostgreSQL database!');
    return await fn(client);
  } finally {
    await client.end();
  }
}

module.exports = { PG_DEFAULTS, createPgConfig, withPgClient };
