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

  // GET /api/journal/logs — logs d'activité filtrables par date et userId
  // Les non-admins ne voient que leurs propres logs
  router.get("/logs", requireAuth, async (req, res) => {
    try {
      const { from, to, userId } = req.query;
      const requesterId = req.auth?.userId;
      const requesterRole = req.auth?.role || "";
      const isAdmin = ADMIN_ROLES.includes(requesterRole);

      const conditions = [];
      const params = [];

      // Restriction: non-admin ne voit que ses propres logs
      if (!isAdmin) {
        params.push(parseInt(requesterId, 10));
        conditions.push(`user_id = $${params.length}`);
      } else if (userId) {
        params.push(parseInt(userId, 10));
        conditions.push(`user_id = $${params.length}`);
      }

      if (from) {
        params.push(from);
        conditions.push(`login_at >= $${params.length}::date`);
      }

      if (to) {
        params.push(to);
        conditions.push(`login_at < ($${params.length}::date + INTERVAL '1 day')`);
      }

      const whereClause = conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      const { rows } = await pool.query(
        `SELECT
           id,
           user_id,
           user_name,
           user_role,
           action,
           login_at  AS timestamp,
           device    AS "deviceInfo",
           ip_address,
           method
         FROM connection_logs
         ${whereClause}
         ORDER BY login_at DESC
         LIMIT 500`,
        params
      );

      return res.json({
        success: true,
        logs: rows.map(r => ({
          id: String(r.id),
          userId: r.user_id ? String(r.user_id) : null,
          userName: r.user_name || String(r.user_id) || "Inconnu",
          userRole: r.user_role || "User",
          action: r.action,
          timestamp: r.timestamp,
          deviceInfo: r.deviceInfo || null,
          ipAddress: r.ip_address || null,
          method: r.method || null,
        })),
      });
    } catch (error) {
      console.error("[journalRoute] GET /logs Error:", error);
      return res.status(500).json({
        message: "Erreur lors de la récupération des logs",
        error: error?.message,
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
