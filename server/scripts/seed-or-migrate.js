import fs from "fs";
import path from "path";
import url from "url";
import { pool } from "../lib/db/pool.js";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const client = await pool.connect();
  try {
    const sqlPath = path.join(__dirname, "..", "db", "tasks.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    await client.query(sql);
    // eslint-disable-next-line no-console
    console.log("[migrate] tasks / agent_state / agent_logs ensured");
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[migrate] failed", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end().catch(() => {});
  }
}

main();

