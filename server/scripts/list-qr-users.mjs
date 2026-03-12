import { pool } from "../lib/db/pool.js";

async function main() {
  try {
    const { rows } = await pool.query(
      "SELECT id, full_name, qr_token FROM users WHERE qr_token IS NOT NULL LIMIT 3"
    );
    console.log(JSON.stringify(rows, null, 2));
  } catch (error) {
    console.error("[list-qr-users] failed", error);
    process.exitCode = 1;
  } finally {
    await pool.end().catch(() => {});
  }
}

main();

