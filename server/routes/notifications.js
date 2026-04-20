import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const ADMIN_ROLES = ["Super Admin", "Admin"];

function mapNotification(r) {
  return {
    id: r.id,
    userId: r.user_id,
    type: r.type,
    title: r.title,
    message: r.message,
    link: r.link || null,
    isRead: r.is_read,
    createdAt: r.created_at,
  };
}

export function registerNotificationsRoutes(app) {
  const router = express.Router();

  // -----------------------------------------------------------------------
  // GET /api/notifications — notifications de l'utilisateur connecté (50 max, non lues en premier)
  // -----------------------------------------------------------------------
  router.get("/", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.auth.userId, 10);
      if (!userId) return res.status(400).json({ message: "Invalid user" });

      const { rows } = await pool.query(
        `SELECT * FROM notifications
         WHERE user_id = $1
         ORDER BY is_read ASC, created_at DESC
         LIMIT 50`,
        [userId]
      );
      return res.json(rows.map(mapNotification));
    } catch (err) {
      console.error("[notifications] GET /", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  // -----------------------------------------------------------------------
  // GET /api/notifications/unread-count — { count: N }
  // -----------------------------------------------------------------------
  router.get("/unread-count", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.auth.userId, 10);
      if (!userId) return res.status(400).json({ message: "Invalid user" });

      const { rows } = await pool.query(
        `SELECT COUNT(*)::integer AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
        [userId]
      );
      return res.json({ count: rows[0]?.count ?? 0 });
    } catch (err) {
      console.error("[notifications] GET /unread-count", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  // -----------------------------------------------------------------------
  // PUT /api/notifications/:id/read — marquer comme lue
  // -----------------------------------------------------------------------
  router.put("/:id/read", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.auth.userId, 10);
      const id = parseInt(req.params.id, 10);
      if (!id || isNaN(id)) return res.status(400).json({ message: "Invalid id" });

      const { rows } = await pool.query(
        `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *`,
        [id, userId]
      );
      if (!rows.length) return res.status(404).json({ message: "Notification not found" });
      return res.json(mapNotification(rows[0]));
    } catch (err) {
      console.error("[notifications] PUT /:id/read", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  // -----------------------------------------------------------------------
  // PUT /api/notifications/read-all — tout marquer comme lu
  // -----------------------------------------------------------------------
  router.put("/read-all", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.auth.userId, 10);
      if (!userId) return res.status(400).json({ message: "Invalid user" });

      await pool.query(
        `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
        [userId]
      );
      return res.json({ success: true });
    } catch (err) {
      console.error("[notifications] PUT /read-all", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  // -----------------------------------------------------------------------
  // POST /api/notifications — créer une notification (admin seulement)
  // -----------------------------------------------------------------------
  router.post("/", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { userId: targetUserId, type, title, message, link } = req.body;
      if (!targetUserId || !type || !title || !message) {
        return res.status(400).json({ message: "userId, type, title and message are required" });
      }

      const { rows } = await pool.query(
        `INSERT INTO notifications (user_id, type, title, message, link)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [parseInt(targetUserId, 10), type, title, message, link || null]
      );
      return res.status(201).json(mapNotification(rows[0]));
    } catch (err) {
      console.error("[notifications] POST /", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  // -----------------------------------------------------------------------
  // DELETE /api/notifications/:id — supprimer une notification
  // -----------------------------------------------------------------------
  router.delete("/:id", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.auth.userId, 10);
      const id = parseInt(req.params.id, 10);
      if (!id || isNaN(id)) return res.status(400).json({ message: "Invalid id" });

      const { rowCount } = await pool.query(
        `DELETE FROM notifications WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );
      if (!rowCount) return res.status(404).json({ message: "Notification not found" });
      return res.status(204).send();
    } catch (err) {
      console.error("[notifications] DELETE /:id", err);
      return res.status(500).json({ message: "Internal server error" });
    }
  });

  app.use("/api/notifications", router);
}
