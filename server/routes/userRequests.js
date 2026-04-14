import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const CREATE_ALLOWED = ["Super Admin", "Admin", "Superviseur", "Quality Control", "Chef de projet"];
const ADMIN_ONLY = ["Super Admin", "Admin"];

export function registerUserRequestsRoutes(app) {
  const router = express.Router();

  router.get("/", requireAuth, async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM user_creation_requests ORDER BY requested_at DESC`
      );
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user requests list error" });
    }
  });

  router.get("/pending", requireAuth, async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM user_creation_requests WHERE status = 'pending' ORDER BY requested_at DESC`
      );
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user requests pending error" });
    }
  });

  router.get("/supervisor/:supervisorId", requireAuth, async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const { rows } = await pool.query(
        `SELECT * FROM user_creation_requests WHERE requested_by = $1 ORDER BY requested_at DESC`,
        [supervisorId]
      );
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user requests by supervisor error" });
    }
  });

  router.post("/", requireAuth, requireRoles(CREATE_ALLOWED), async (req, res) => {
    try {
      const { firstName, lastName, email, role, department, position, requestedBy } = req.body || {};
      if (!firstName || !email || !role || !requestedBy) {
        return res.status(400).json({ message: "firstName, email, role, requestedBy requis" });
      }
      const { rows } = await pool.query(
        `
          INSERT INTO user_creation_requests
            (first_name, last_name, email, role, department, position, requested_by, requested_at, status, updated_at)
          VALUES
            ($1, $2, $3, $4, $5, $6, $7, NOW(), 'pending', NOW())
          RETURNING *
        `,
        [firstName, lastName || "", email, role, department || null, position || null, requestedBy]
      );
      return res.status(201).json(rows[0]);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user request create error" });
    }
  });

  router.patch("/:id/approve", requireAuth, requireRoles(ADMIN_ONLY), async (req, res) => {
    try {
      const { id } = req.params;
      const { adminId, temporaryPassword } = req.body || {};
      const { rows } = await pool.query(
        `
          UPDATE user_creation_requests
          SET status = 'approved',
              approved_by = $1,
              approved_at = NOW(),
              temporary_password = COALESCE($2, temporary_password),
              updated_at = NOW()
          WHERE id = $3
          RETURNING *
        `,
        [adminId || req.auth?.userId || null, temporaryPassword || null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Demande introuvable" });
      return res.json(rows[0]);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user request approve error" });
    }
  });

  router.patch("/:id/reject", requireAuth, requireRoles(ADMIN_ONLY), async (req, res) => {
    try {
      const { id } = req.params;
      const { adminId, rejectionReason } = req.body || {};
      const { rows } = await pool.query(
        `
          UPDATE user_creation_requests
          SET status = 'rejected',
              rejected_by = $1,
              rejected_at = NOW(),
              rejection_reason = $2,
              updated_at = NOW()
          WHERE id = $3
          RETURNING *
        `,
        [adminId || req.auth?.userId || null, rejectionReason || null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Demande introuvable" });
      return res.json(rows[0]);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user request reject error" });
    }
  });

  app.use("/api/user-requests", router);
}
