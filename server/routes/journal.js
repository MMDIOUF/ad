import express from "express";
import { pool } from "../lib/db/pool.js";

export function registerJournalRoutes(app) {
  const router = express.Router();

  // Lister les entrées du journal de connexion (trié par date décroissante)
  router.get("/", async (req, res) => {
    try {
      const { limit = 50, offset = 0 } = req.query;
      
      const { rows } = await pool.query(
        `
          SELECT id, user_id, ip_address, device, login_at, method
          FROM connection_logs
          ORDER BY login_at DESC
          LIMIT $1 OFFSET $2
        `,
        [parseInt(limit), parseInt(offset)]
      );

      return res.json({
        success: true,
        journal: rows
      });
    } catch (error) {
      console.error("[journalRoute] Error:", error);
      return res.status(500).json({
        message: "Erreur lors de la récupération du journal",
        error: error?.message
      });
    }
  });

  app.use("/api/journal", router);
}
