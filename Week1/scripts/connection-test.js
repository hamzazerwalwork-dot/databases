import { Client } from 'pg';
import { createPgConfig, withPgClient } from '../../shared/pg-connection.js';

async function testConnection() {
  await withPgClient(new Client(createPgConfig('userdb')), async (client) => {
    const result = await client.query('SELECT 1 + 1 AS solution');
    console.log('The solution is:', result.rows[0].solution);
  });
}

testConnection();
