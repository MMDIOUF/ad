import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

export function registerStatsRoutes(app) {
  const router = express.Router();

  /** Agrégats temps réel pour tableaux de bord (PostgreSQL) */
  router.get(
    "/dashboard",
    requireAuth,
    requireRoles(["Super Admin", "Admin", "Superviseur", "Quality Control", "Chef de projet"]),
    async (_req, res) => {
    try {
      const usersTotal = await pool.query(
        `SELECT COUNT(*)::int AS c FROM users`
      );
      const taLike = await pool.query(
        `
        SELECT COUNT(*)::int AS c FROM users
        WHERE LOWER(COALESCE(role, '')) LIKE '%télé%'
           OR LOWER(COALESCE(role, '')) LIKE '%tele%'
           OR LOWER(COALESCE(role, '')) IN ('ta', 'téléopérateur', 'teleoperateur')
        `
      );
      const loginsToday = await pool.query(
        `
        SELECT COUNT(*)::int AS c FROM connection_logs
        WHERE COALESCE(action, 'login') = 'login'
          AND login_at >= date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
        `
      );
      const loginsWeek = await pool.query(
        `
        SELECT COUNT(*)::int AS c FROM connection_logs
        WHERE COALESCE(action, 'login') = 'login'
          AND login_at >= (NOW() AT TIME ZONE 'UTC') - INTERVAL '7 days'
        `
      );

      return res.json({
        usersTotal: usersTotal.rows[0]?.c ?? 0,
        taCount: taLike.rows[0]?.c ?? 0,
        loginsToday: loginsToday.rows[0]?.c ?? 0,
        loginsLast7Days: loginsWeek.rows[0]?.c ?? 0,
        generatedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.error("[stats] /dashboard", e);
      return res.status(500).json({ message: e?.message || "stats error" });
    }
    }
  );

  app.use("/api/stats", router);
}
