import pkg from 'pg';
const { Pool } = pkg;

// Configuration DB (via env) — ne jamais committer de secrets.
const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL;
if (!connectionString) {
  // eslint-disable-next-line no-console
  console.error("[sync] DATABASE_URL manquant. Configurez DATABASE_URL (ou SUPABASE_DATABASE_URL) avant d'exécuter ce script.");
  process.exit(1);
}

const pool = new Pool({ connectionString });

async function migrateZKD() {
  try {
    console.log('[sync] Tentative d\'ajout de ZKD sur Supabase...');
    
    // Insérer l'utilisateur ZKD
    await pool.query(`
      INSERT INTO users (id, email, full_name, role, teleop_code)
      VALUES ('ZKD', 'zkd@adminta.com', 'ZKD', 'Admin', 'ZKD')
      ON CONFLICT (id) DO UPDATE SET 
        role = EXCLUDED.role,
        full_name = EXCLUDED.full_name
      RETURNING id
    `);
    
    console.log('[sync] Succès : ZKD est maintenant présent sur Supabase.');
    process.exit(0);
  } catch (err) {
    console.error('[sync] Erreur de synchronisation:', err.message);
    if (err.message.includes('timeout') || err.message.includes('ETIME')) {
      console.log('CONSEIL : Votre connexion réseau semble bloquer l\'accès direct à Supabase (Port 5432).');
    }
    process.exit(1);
  }
}

migrateZKD();
