import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const ADMIN_ROLES = ["admin", "super_admin", "rp", "dgap_admin"];

export function registerJournalRoutes(app) {
  const router = express.Router();

  // Lister les entrées du journal — accès réservé aux admins
  router.get("/", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { limit = 100, offset = 0 } = req.query;

      const { rows } = await pool.query(
        `
          SELECT
            id, user_id, user_name, user_role, ip_address, device, login_at as timestamp, method, action
          FROM connection_logs
          ORDER BY login_at DESC
          LIMIT $1 OFFSET $2
        `,
        [parseInt(limit), parseInt(offset)]
      );

      return res.json({
        success: true,
        journal: rows.map(r => ({
          ...r,
          userId: r.user_id,
          userName: r.user_name || r.user_id,
          userRole: r.user_role || 'User',
          id: String(r.id)
        }))
      });
    } catch (error) {
      console.error("[journalRoute] Error:", error);
      return res.status(500).json({
        message: "Erreur lors de la récupération du journal",
        error: error?.message
      });
    }
  });

  // Ajouter une entrée au journal (ex: logout) — utilisateur authentifié uniquement
  // Le userId est forcé depuis le token JWT, pas depuis le body
  router.post("/", requireAuth, async (req, res) => {
    try {
      const { action, method, device } = req.body;
      const userId = req.auth.userId;

      if (!action) {
        return res.status(400).json({ message: "action is required" });
      }

      // Récupérer le nom/rôle depuis la DB pour éviter la falsification via body
      const { rows } = await pool.query(
        "SELECT full_name, role FROM users WHERE id = $1",
        [userId]
      );
      const user = rows[0];

      await pool.query(
        `INSERT INTO connection_logs (user_id, user_name, user_role, ip_address, device, login_at, method, action)
         VALUES ($1, $2, $3, $4, $5, NOW(), $6, $7)`,
        [
          userId,
          user?.full_name || userId,
          user?.role || 'User',
          req.ip || req.socket?.remoteAddress,
          device || req.headers['user-agent'],
          method || 'manual',
          action
        ]
      );

      return res.json({ success: true });
    } catch (error) {
      console.error("[journalRoute] POST Error:", error);
      return res.status(500).json({ message: "Erreur lors de l'enregistrement du journal" });
    }
  });

  app.use("/api/journal", router);
}
