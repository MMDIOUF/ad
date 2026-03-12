const { pool } = require('./server/lib/db/pool.js');

async function inspectSchema() {
  try {
    const { rows } = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'users'
    `);
    console.log('Columns in users table:');
    rows.forEach(row => console.log(`- ${row.column_name}: ${row.data_type}`));
  } catch (error) {
    console.error('Error inspecting schema:', error);
  } finally {
    process.exit();
  }
}

inspectSchema();
