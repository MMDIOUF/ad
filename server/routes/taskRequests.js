import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const CREATE_ALLOWED = ["Super Admin", "Admin", "Superviseur", "Quality Control", "Chef de projet"];
const ADMIN_ONLY = ["Super Admin", "Admin"];

export function registerTaskRequestsRoutes(app) {
  const router = express.Router();

  router.get("/", requireAuth, async (_req, res) => {
    try {
      const { rows } = await pool.query(`SELECT * FROM task_creation_requests ORDER BY created_at DESC`);
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "task requests list error" });
    }
  });

  router.post("/", requireAuth, requireRoles(CREATE_ALLOWED), async (req, res) => {
    try {
      const { title, description, priority, dueDate, assignedTo, requestedBy, requestedByName } = req.body || {};
      if (!title || !requestedBy) {
        return res.status(400).json({ message: "title et requestedBy requis" });
      }
      const { rows } = await pool.query(
        `
          INSERT INTO task_creation_requests
            (title, description, priority, due_date, assigned_to, requested_by, requested_by_name, status, created_at, updated_at)
          VALUES
            ($1, $2, $3, $4, $5, $6, $7, 'pending', NOW(), NOW())
          RETURNING *
        `,
        [title, description || "", priority || "medium", dueDate || null, assignedTo || null, requestedBy, requestedByName || null]
      );
      return res.status(201).json(rows[0]);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "task request create error" });
    }
  });

  router.patch("/:id", requireAuth, requireRoles(CREATE_ALLOWED), async (req, res) => {
    try {
      const { id } = req.params;
      const { title, description, priority, dueDate, assignedTo } = req.body || {};
      const { rows } = await pool.query(
        `
          UPDATE task_creation_requests
          SET title = COALESCE($1, title),
              description = COALESCE($2, description),
              priority = COALESCE($3, priority),
              due_date = COALESCE($4, due_date),
              assigned_to = COALESCE($5, assigned_to),
              updated_at = NOW()
          WHERE id = $6
          RETURNING *
        `,
        [title || null, description || null, priority || null, dueDate || null, assignedTo || null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Demande introuvable" });
      return res.json(rows[0]);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "task request update error" });
    }
  });

  router.patch("/:id/approve", requireAuth, requireRoles(ADMIN_ONLY), async (req, res) => {
    try {
      const { id } = req.params;
      const { approverId } = req.body || {};
      const requestRows = await pool.query(`SELECT * FROM task_creation_requests WHERE id = $1 LIMIT 1`, [id]);
      if (!requestRows.rows.length) return res.status(404).json({ message: "Demande introuvable" });
      const reqRow = requestRows.rows[0];

      const payload = {
        description: reqRow.description || "",
        priority: reqRow.priority || "medium",
        dueDate: reqRow.due_date || null,
        category: "Administration",
      };
      const taskCreated = await pool.query(
        `
          INSERT INTO tasks (title, payload, status, assigned_to, created_at, updated_at)
          VALUES ($1, $2::jsonb, 'pending', $3, NOW(), NOW())
          RETURNING id, title, payload, status, assigned_to, created_at, updated_at
        `,
        [reqRow.title, JSON.stringify(payload), reqRow.assigned_to || null]
      );
      const updatedReq = await pool.query(
        `
          UPDATE task_creation_requests
          SET status = 'approved', decision_by = $1, updated_at = NOW()
          WHERE id = $2
          RETURNING *
        `,
        [approverId || req.auth?.userId || null, id]
      );
      return res.json({ request: updatedReq.rows[0], task: taskCreated.rows[0] });
    } catch (e) {
      return res.status(500).json({ message: e?.message || "task request approve error" });
    }
  });

  router.patch("/:id/reject", requireAuth, requireRoles(ADMIN_ONLY), async (req, res) => {
    try {
      const { id } = req.params;
      const { approverId, note } = req.body || {};
      const { rows } = await pool.query(
        `
          UPDATE task_creation_requests
          SET status = 'rejected', decision_by = $1, decision_note = $2, updated_at = NOW()
          WHERE id = $3
          RETURNING *
        `,
        [approverId || req.auth?.userId || null, note || null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Demande introuvable" });
      return res.json(rows[0]);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "task request reject error" });
    }
  });

  app.use("/api/task-requests", router);
}
