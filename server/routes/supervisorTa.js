import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const ACCESS_ROLES = ["Super Admin", "Admin", "Superviseur", "Quality Control", "Chef de projet"];

export function registerSupervisorTaRoutes(app) {
  const router = express.Router();

  router.get("/:supervisorId/assigned-ids", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const { rows } = await pool.query(
        `SELECT ta_id::text AS id FROM supervisor_ta_assignments WHERE supervisor_id::text = $1 ORDER BY created_at DESC`,
        [supervisorId]
      );
      return res.json(rows.map((r) => r.id));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "assigned ids error" });
    }
  });

  router.get("/:supervisorId/assigned", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const { rows } = await pool.query(
        `
          SELECT u.id::text AS id, u.email, u.full_name AS "fullName", u.role, u.created_at AS "createdAt", u.updated_at AS "updatedAt"
          FROM supervisor_ta_assignments s
          JOIN users u ON u.id = s.ta_id
          WHERE s.supervisor_id::text = $1
          ORDER BY s.created_at DESC
        `,
        [supervisorId]
      );
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "assigned users error" });
    }
  });

  router.get("/:supervisorId/available", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const { rows } = await pool.query(
        `
          SELECT u.id::text AS id, u.email, u.full_name AS "fullName", u.role, u.created_at AS "createdAt", u.updated_at AS "updatedAt"
          FROM users u
          WHERE LOWER(COALESCE(u.role, '')) IN ('téléopérateur','teleoperateur','ta')
            AND NOT EXISTS (
              SELECT 1 FROM supervisor_ta_assignments s
              WHERE s.supervisor_id::text = $1 AND s.ta_id = u.id
            )
          ORDER BY u.created_at DESC
        `,
        [supervisorId]
      );
      return res.json(rows);
    } catch (e) {
      return res.status(500).json({ message: e?.message || "available users error" });
    }
  });

  router.post("/:supervisorId/assign", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const { taId } = req.body || {};
      if (!taId) return res.status(400).json({ message: "taId requis" });
      await pool.query(
        `
          INSERT INTO supervisor_ta_assignments (supervisor_id, ta_id, created_at)
          VALUES ($1::int, $2::int, NOW())
          ON CONFLICT (supervisor_id, ta_id) DO NOTHING
        `,
        [supervisorId, taId]
      );
      return res.status(204).send();
    } catch (e) {
      return res.status(500).json({ message: e?.message || "assign ta error" });
    }
  });

  router.post("/:supervisorId/unassign", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const { taId } = req.body || {};
      if (!taId) return res.status(400).json({ message: "taId requis" });
      await pool.query(`DELETE FROM supervisor_ta_assignments WHERE supervisor_id::text = $1 AND ta_id::text = $2`, [
        supervisorId,
        taId,
      ]);
      return res.status(204).send();
    } catch (e) {
      return res.status(500).json({ message: e?.message || "unassign ta error" });
    }
  });

  app.use("/api/supervisor-ta", router);
}
