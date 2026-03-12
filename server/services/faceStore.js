import { pool } from "../lib/db/pool.js";

export async function upsertFacialDescriptor(userId, descriptorArray) {
  const json = JSON.stringify(descriptorArray);
  await pool.query(
    `
      UPDATE users
      SET facial_descriptor = $1
      WHERE id = $2
    `,
    [json, userId]
  );
}

export async function getAllFacialDescriptors() {
  const { rows } = await pool.query(
    `
      SELECT id, facial_descriptor
      FROM users
      WHERE facial_descriptor IS NOT NULL
    `
  );

  return rows
    .map((row) => {
      try {
        const desc = JSON.parse(row.facial_descriptor);
        return { id: row.id, descriptor: desc };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

