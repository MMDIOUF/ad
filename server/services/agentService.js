import { pool } from "../lib/db/pool.js";

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function acquirePendingTask(agentName) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `
        SELECT id, title, payload
        FROM tasks
        WHERE status = 'pending'
        ORDER BY id
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      `
    );

    const task = rows[0];
    if (!task) return null;

    await client.query(
      `
        UPDATE tasks
        SET status = 'in_progress',
            agent_locked_by = $1,
            locked_at = NOW(),
            updated_at = NOW()
        WHERE id = $2
      `,
      [agentName, task.id]
    );

    return task;
  });
}

export async function completeTask(taskId, agentName, error = null) {
  const status = error ? "failed" : "completed";
  await pool.query(
    `
      UPDATE tasks
      SET status = $1,
          completed_at = NOW(),
          error_message = $2,
          updated_at = NOW()
      WHERE id = $3
        AND agent_locked_by = $4
    `,
    [status, error ? String(error) : null, taskId, agentName]
  );

  await pool.query(
    `
      INSERT INTO agent_logs (agent_name, task_id, level, message, context)
      VALUES ($1, $2, $3, $4, $5)
    `,
    [
      agentName,
      taskId,
      error ? "error" : "info",
      error ? "Task failed" : "Task completed",
      error ? { error: String(error) } : {},
    ]
  );
}

export async function updateAgentState(agentName, fields) {
  const keys = Object.keys(fields);
  if (!keys.length) return;

  const assignments = keys
    .map((k, i) => `${k} = $${i + 2}`)
    .join(", ");

  const values = keys.map((k) => fields[k]);

  await pool.query(
    `
      INSERT INTO agent_state (agent_name, ${keys.join(", ")})
      VALUES ($1, ${keys.map((_, i) => `$${i + 2}`).join(", ")})
      ON CONFLICT (agent_name)
      DO UPDATE SET ${assignments}
    `,
    [agentName, ...values]
  );
}

export async function logAgentEvent(agentName, { type, targetAgent = null, taskId = null, payload = null }) {
  await pool.query(
    `
      INSERT INTO agent_events (agent_name, type, target_agent, task_id, payload)
      VALUES ($1, $2, $3, $4, $5)
    `,
    [agentName, type, targetAgent, taskId, payload]
  );
}

export async function getRecentAgentEvents(agentName, minutes = 5) {
  const { rows } = await pool.query(
    `
      SELECT *
      FROM agent_events
      WHERE created_at >= NOW() - ($1::interval)
        AND (target_agent IS NULL OR target_agent = $2)
      ORDER BY created_at DESC
      LIMIT 100
    `,
    [`${minutes} minutes`, agentName]
  );
  return rows;
}

