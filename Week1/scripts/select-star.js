import { Client } from 'pg';
import { createPgConfig, withPgClient } from '../../shared/pg-connection.js';

async function selectAll() {
  await withPgClient(new Client(createPgConfig('userdb')), async (client) => {
    const selectQuery = "SELECT * FROM student";
    
    console.log("Going to run:", selectQuery);
    const result = await client.query(selectQuery);
    
    console.log('Query results:');
    result.rows.forEach((row, index) => {
      console.log(`Row ${index}:`, row);
    });
  });
}

selectAll();
