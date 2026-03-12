import { pool } from "../lib/db/pool.js";

async function main() {
  try {
    const { rows } = await pool.query(
      "SELECT id, full_name, email, role FROM users WHERE LOWER(role) IN ('admin','super admin') ORDER BY role, id"
    );
    console.log(JSON.stringify(rows, null, 2));
  } catch (error) {
    console.error("[list-admins] failed", error);
    process.exitCode = 1;
  } finally {
    await pool.end().catch(() => {});
  }
}

main();

