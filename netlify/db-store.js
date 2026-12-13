import { getDatabase } from '@netlify/database';

let client;

function database() {
  if (!client) {
    client = getDatabase();
    client.pool.on('error', (error) => console.error('Database connection closed:', error.message));
  }
  return client;
}

export async function readData() {
  const [row] = await database().sql`SELECT data FROM app_data WHERE id = 1`;
  return row.data;
}

export async function updateData(change) {
  const connection = await database().pool.connect();
  try {
    await connection.query('BEGIN');
    const { rows } = await connection.query('SELECT data FROM app_data WHERE id = 1 FOR UPDATE');
    const data = rows[0].data;
    const result = change(data);
    await connection.query('UPDATE app_data SET data = $1 WHERE id = 1', [data]);
    await connection.query('COMMIT');
    return result;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}
