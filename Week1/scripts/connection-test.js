import { Client } from 'pg';

// Database connection configuration
const config = {
  host: 'localhost',
  user: 'hyfuser',
  password: 'hyfpassword',
  database: 'userdb',
  port: 5432,
};

const client = new Client(config);

export async function testConnection(pgClient = client) {
  try {
    await pgClient.connect();
    console.log('Connected to PostgreSQL database!');
    
    const result = await pgClient.query('SELECT 1 + 1 AS solution');
    console.log('The solution is:', result.rows[0].solution);
    return result.rows[0].solution;
  } catch (error) {
    console.error('Connection error:', error);
    throw error;
  } finally {
    await pgClient.end();
  }
}

const isMainModule = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMainModule) {
  testConnection();
}
