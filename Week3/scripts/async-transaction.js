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

export async function performTransaction(pgClient = client) {
  try {
    await pgClient.connect();
    console.log('Connected to PostgreSQL database!');

    // Begin transaction
    await pgClient.query('BEGIN');
    console.log('Transaction started');

    try {
      // Update student grades within transaction
      const result1 = await pgClient.query(
        'UPDATE students SET grade = $1 WHERE student_number = $2', 
        [10, 4444]
      );
      console.log(`Updated ${result1.rowCount} row(s) - Student 4444 grade to 10`);

      const result2 = await pgClient.query(
        'UPDATE students SET grade = $1 WHERE student_number = $2', 
        [2, 3333]
      );
      console.log(`Updated ${result2.rowCount} row(s) - Student 3333 grade to 2`);

      // Commit the transaction
      await pgClient.query('COMMIT');
      console.log('Transaction committed successfully');

    } catch (transactionError) {
      // Rollback transaction on error
      await pgClient.query('ROLLBACK');
      console.error('Transaction rolled back due to error:', transactionError);
      throw transactionError;
    }

  } catch (error) {
    console.error('Error in transaction:', error);
    throw error;
  } finally {
    await pgClient.end();
  }
}

const isMainModule = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMainModule) {
  performTransaction();
}
