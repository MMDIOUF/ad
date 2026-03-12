import { pool } from "../lib/db/pool.js";

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Ensure qr_token column
    await client.query(`
      ALTER TABLE IF EXISTS users
      ADD COLUMN IF NOT EXISTS qr_token VARCHAR(255) UNIQUE;
    `);

    // Ensure external_id, full_name, role, department
    await client.query(`
      ALTER TABLE IF EXISTS users
      ADD COLUMN IF NOT EXISTS external_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS full_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS role VARCHAR(255),
      ADD COLUMN IF NOT EXISTS department VARCHAR(255);
    `);

    // Ensure facial_descriptor as TEXT for JSON payload
    await client.query(`
      ALTER TABLE IF EXISTS users
      ADD COLUMN IF NOT EXISTS facial_descriptor TEXT;
    `);

    // Normalize password hash / email lengths
    await client.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'users'
            AND column_name = 'password_hash'
        ) THEN
          ALTER TABLE users
          ALTER COLUMN password_hash TYPE VARCHAR(255);
        END IF;

        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'users'
            AND column_name = 'email'
        ) THEN
          ALTER TABLE users
          ALTER COLUMN email TYPE VARCHAR(255);
        END IF;
      END$$;
    `);

    // Ensure connection_journal table for unified logs
    await client.query(`
      CREATE TABLE IF NOT EXISTS connection_journal (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(255),
        full_name VARCHAR(255),
        role VARCHAR(255),
        login_type VARCHAR(50),
        ip_address VARCHAR(50),
        user_agent TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query("COMMIT");
    // eslint-disable-next-line no-console
    console.log("[normalize] users/auth columns ensured");
  } catch (error) {
    await client.query("ROLLBACK");
    // eslint-disable-next-line no-console
    console.error("[normalize] failed", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end().catch(() => {});
  }
}

main();

