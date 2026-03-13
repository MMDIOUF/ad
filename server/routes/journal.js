import express from "express";
import { pool } from "../lib/db/pool.js";

export function registerJournalRoutes(app) {
  const router = express.Router();

  // Lister les entrées du journal (trié par date décroissante)
  router.get("/", async (req, res) => {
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

  // Ajouter une entrée manuelle au journal (ex: logout)
  router.post("/", async (req, res) => {
    try {
      const { userId, userName, userRole, action, method, device } = req.body;
      
      if (!userId || !action) {
        return res.status(400).json({ message: "userId and action are required" });
      }

      await pool.query(
        `INSERT INTO connection_logs (user_id, user_name, user_role, ip_address, device, login_at, method, action)
         VALUES ($1, $2, $3, $4, $5, NOW(), $6, $7)`,
        [
          userId,
          userName || userId,
          userRole || 'User',
          req.headers['x-forwarded-for'] || req.socket.remoteAddress,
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
