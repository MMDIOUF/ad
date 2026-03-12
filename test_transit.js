
import { pool } from './server/lib/db/pool.js';

async function testTransit() {
  console.log('--- Testing QR Persistence (Transit) ---');
  
  const { rows: users } = await pool.query('SELECT id, email, full_name FROM users WHERE qr_token IS NULL LIMIT 5');
  
  if (users.length === 0) {
    console.log('No users without QR found. DB might be already populated.');
    process.exit();
  }

  for (const user of users) {
    const token = `ADMINTA|${user.id}|${Date.now()}`;
    console.log(`Enrolling for user ${user.id} (${user.full_name}) with token ${token}...`);
    
    const { rows: updated } = await pool.query(
      `UPDATE users SET qr_token = $1 WHERE id = $2 RETURNING qr_token`,
      [token, user.id]
    );
    
    if (updated.length > 0 && updated[0].qr_token === token) {
      console.log(`✅ Success for ${user.id}`);
    } else {
      console.log(`❌ FAILED for ${user.id}`);
    }
  }
  
  console.log('--- Verification ---');
  const { rows: total } = await pool.query('SELECT COUNT(*) FROM users WHERE qr_token IS NOT NULL');
  console.log(`Total users with QR in DB: ${total[0].count}`);
  
  process.exit();
}

testTransit().catch(e => { console.error(e); process.exit(1); });
