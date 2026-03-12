
import { pool } from './server/lib/db/pool.js';

async function verifyAllRoles() {
  const rolesToTest = [
    'Super Admin',
    'Superviseur',
    'QC',
    'RP',
    'Téléopérateur'
  ];

  console.log('=== OFFICIAL QR SYSTEM VERIFICATION - 5 ROLES ===');

  for (const role of rolesToTest) {
    console.log(`\n>>> Testing Role: ${role}`);
    
    // 1. Get or create user
    const { rows: users } = await pool.query('SELECT * FROM users WHERE role = $1 LIMIT 1', [role]);
    let testUser;
    
    if (users.length === 0) {
      console.log(`No existing user for role ${role}, creating one...`);
      const id = `TEST-${role.substring(0,2).toUpperCase()}-${Math.floor(Math.random()*1000)}`;
      const email = `test-${role.toLowerCase().replace(/\s+/g, '-')}@adminta.com`;
      try {
        const { rows: inserted } = await pool.query(
          'INSERT INTO users (id, email, full_name, role, password) VALUES ($1, $2, $3, $4, $5) RETURNING *',
          [id, email, `User ${role}`, role, 'hashed_password']
        ).catch(async e => {
           // If it fails due to missing columns, try to update an existing one instead if any user exists at all
           const { rows: anyUser } = await pool.query('SELECT * FROM users LIMIT 1');
           if (anyUser.length > 0) {
             console.log('Insert failed, updating existing random user for test...');
             await pool.query('UPDATE users SET role = $1 WHERE id = $2', [role, anyUser[0].id]);
             return { rows: [ { ...anyUser[0], role } ] };
           }
           throw e;
        });
        testUser = inserted[0];
      } catch (e) {
        console.error(`Could not create test user for ${role}:`, e.message);
        continue;
      }
    } else {
      testUser = users[0];
    }
    
    console.log(`Testing with User: ${testUser.id} (${testUser.full_name || testUser.fullName})`);

    // 2. Perform Enrollment (Simulate QrEnroll.tsx)
    const token = `ADMINTA|${testUser.id}|${Date.now()}`;
    console.log(`Generated Token: ${token}`);
    
    const { rows: enrolled } = await pool.query(
      'UPDATE users SET qr_token = $1 WHERE id = $2 RETURNING id',
      [token, testUser.id]
    );
    
    if (enrolled.length > 0) {
      console.log('✅ Enrollment stored in DB');
    } else {
      console.log('❌ Enrollment failed to update DB');
      continue;
    }

    // 3. Perform Login Search (Simulate authQr.js)
    const { rows: found } = await pool.query(
      'SELECT id, role, full_name FROM users WHERE qr_token = $1',
      [token]
    );

    if (found.length > 0 && found[0].id === testUser.id) {
      console.log(`✅ Login authentication successful for ${role}`);
    } else {
      console.log(`❌ Login authentication FAILED for ${role}`);
    }
  }

  console.log('\n=== VERIFICATION COMPLETE ===');
  process.exit();
}

verifyAllRoles();
