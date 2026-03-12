import { pool } from './server/lib/db/pool.js';

async function inspectSchema() {
  try {
    const { rows } = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
    `);
    const requiredCols = ['qr_token', 'facial_descriptor', 'teleop_code'];
    const cols = rows.map(r => r.column_name);
    const missing = requiredCols.filter(c => !cols.includes(c));
    console.log('Missing columns:', missing);
    console.log('All columns:', cols.join(', '));
    
    const { rows: indexes } = await pool.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'users'
    `);
    console.log('Indexes on users table:');
    indexes.forEach(idx => console.log(`- ${idx.indexname}: ${idx.indexdef}`));
    console.log('--- End of Columns ---');
  } catch (error) {
    console.error('Error inspecting schema:', error);
  } finally {
    process.exit();
  }
}

inspectSchema();
