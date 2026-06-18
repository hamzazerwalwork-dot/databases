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

export async function selectAll(pgClient = client) {
  try {
    await pgClient.connect();
    console.log('Connected to PostgreSQL database!');
    
    const selectQuery = "SELECT * FROM student";
    
    console.log("Going to run:", selectQuery);
    const result = await pgClient.query(selectQuery);
    
    console.log('Query results:');
    result.rows.forEach((row, index) => {
      console.log(`Row ${index}:`, row);
    });
    return result.rows;
  } catch (error) {
    console.error('Error executing query:', error);
    throw error;
  } finally {
    await pgClient.end();
  }
}

const isMainModule = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMainModule) {
  selectAll();
}
