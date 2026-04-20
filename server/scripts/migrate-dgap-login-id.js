import { pool } from "../lib/db/pool.js";

/**
 * Attribue à chaque utilisateur un login_id de la forme "dgap-<teleop_code>"
 * (ex : teleop_code="aym" → login_id="dgap-aym").
 * Si teleop_code est absent, repli sur l'ID numérique ("dgap-42").
 * Le mot de passe reste inchangé.
 */
async function main() {
  const client = await pool.connect();
  try {
    // 1. Ensure column exists (outside transaction to avoid abort issues)
    await client.query(`
      ALTER TABLE IF EXISTS users
      ADD COLUMN IF NOT EXISTS login_id TEXT;
    `).catch(() => {});

    // 2. Drop unique constraint if exists (clean slate), then re-add after update
    await client.query(`
      ALTER TABLE users DROP CONSTRAINT IF EXISTS unique_login_id;
    `).catch(() => {});

    // 3. Update all login_ids
    await client.query("BEGIN");

    const { rowCount } = await client.query(`
      UPDATE users
      SET login_id   = 'dgap-' || LOWER(
                         COALESCE(NULLIF(TRIM(teleop_code), ''), CAST(id AS TEXT))
                       ),
          updated_at = NOW()
      WHERE id IS NOT NULL;
    `);

    await client.query("COMMIT");

    // 4. Re-add unique constraint outside transaction
    await client.query(`
      ALTER TABLE users ADD CONSTRAINT unique_login_id UNIQUE (login_id);
    `).catch(() => {});

    // eslint-disable-next-line no-console
    console.log(`[migrate-dgap-login-id] done — ${rowCount} utilisateur(s) mis à jour`);

    // 5. Afficher un aperçu
    const { rows } = await pool.query(`
      SELECT id, full_name, role, teleop_code, login_id
      FROM users
      ORDER BY id
      LIMIT 20
    `);
    // eslint-disable-next-line no-console
    console.table(rows.map(r => ({
      id: r.id,
      nom: r.full_name,
      role: r.role,
      teleop_code: r.teleop_code,
      login_id: r.login_id,
      mdp: mapRoleToPasswordCode(r.role),
    })));

  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    // eslint-disable-next-line no-console
    console.error("[migrate-dgap-login-id] failed", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end().catch(() => {});
  }
}

function mapRoleToPasswordCode(role) {
  if (!role) return "2";
  const raw = String(role);
  const n = raw.toLowerCase();
  if (raw === "DGAP-DIR" || raw.startsWith("DGAP-DC-")) return "1";
  if (n.includes("super admin") || n === "admin") return "1";
  if (raw === "DGAP-INS" || raw.startsWith("DRAP-") || raw.startsWith("ETS-")) return "2";
  if (n.includes("superviseur") || n.includes("chef de projet") || n.includes("quality control")) return "2";
  if (raw.startsWith("DGAP-")) return "3";
  if (n.includes("téléopérateur") || n.includes("teleoperateur") || n === "ta") return "3";
  return "2";
}

main();
