/**
 * Compte de connexion : identifiant « mmd », mot de passe « 1 » (rôle Admin = code 1, sans bcrypt).
 *
 *   node server/scripts/seed-user-mmd.js
 */
import { pool } from "../lib/db/pool.js";

async function main() {
  const email = "mmd@pointage.mj.local";
  const identifier = "mmd";

  const { rows: colRows } = await pool.query(`
    SELECT data_type
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'id'
  `);
  const idType = colRows[0]?.data_type || "integer";

  let idValue;
  if (idType === "integer" || idType === "bigint" || idType === "smallint") {
    const { rows } = await pool.query(
      "SELECT (COALESCE(MAX(id::bigint), 0) + 1)::bigint AS next_id FROM users"
    );
    idValue = rows[0]?.next_id ?? 1;
  } else {
    idValue = identifier;
  }

  const { rows: existing } = await pool.query(
    `
    SELECT id FROM users
    WHERE LOWER(COALESCE(teleop_code, '')) = LOWER($1)
       OR LOWER(COALESCE(external_id, '')) = LOWER($1)
    LIMIT 1
    `,
    [identifier]
  );

  if (existing.length) {
    await pool.query(
      `
      UPDATE users SET
        email = $2,
        full_name = $3,
        role = $4,
        external_id = $5,
        teleop_code = $6,
        password_hash = NULL,
        updated_at = NOW()
      WHERE id = $1
      `,
      [existing[0].id, email, "MMD", "Admin", identifier, identifier]
    );
    // eslint-disable-next-line no-console
    console.log("[seed-user-mmd] Compte mis à jour (id =", existing[0].id, ").");
  } else {
    await pool.query(
      `
      INSERT INTO users (id, email, full_name, role, external_id, teleop_code)
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [idValue, email, "MMD", "Admin", identifier, identifier]
    );
    // eslint-disable-next-line no-console
    console.log("[seed-user-mmd] Compte créé (id =", idValue, ").");
  }

  // eslint-disable-next-line no-console
  console.log("[seed-user-mmd] Connexion : identifiant « mmd », mot de passe « 1 ».");

  await pool.end();
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error("[seed-user-mmd]", e);
  process.exitCode = 1;
});
