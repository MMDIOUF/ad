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

  router.get(
    "/compliance-summary",
    requireAuth,
    requireRoles(["Super Admin", "Admin", "Superviseur", "Quality Control", "Chef de projet"]),
    async (_req, res) => {
      try {
        const [totalUsers, usersWithQr, usersWithFace, usersWithMfa, security24h, failed24h, duplicateBlocked, logins24h, p95Login] = await Promise.all([
          pool.query(`SELECT COUNT(*)::int AS c FROM users`),
          pool.query(`SELECT COUNT(*)::int AS c FROM users WHERE qr_token IS NOT NULL AND LENGTH(TRIM(qr_token)) > 0`),
          pool.query(`SELECT COUNT(*)::int AS c FROM users WHERE facial_descriptor IS NOT NULL AND LENGTH(TRIM(facial_descriptor)) > 0`),
          pool.query(`SELECT COUNT(*)::int AS c FROM users WHERE COALESCE(mfa_enabled, FALSE) = TRUE`),
          pool.query(`SELECT COUNT(*)::int AS c FROM security_events WHERE created_at >= NOW() - INTERVAL '24 hours'`),
          pool.query(`SELECT COUNT(*)::int AS c FROM security_events WHERE event_type LIKE '%failed%' AND created_at >= NOW() - INTERVAL '24 hours'`),
          pool.query(`SELECT COUNT(*)::int AS c FROM security_events WHERE event_type LIKE '%blocked_duplicate%'`),
          pool.query(`SELECT COUNT(*)::int AS c FROM connection_logs WHERE COALESCE(action, 'login') = 'login' AND login_at >= NOW() - INTERVAL '24 hours'`),
          pool.query(`
            SELECT COALESCE(
              PERCENTILE_CONT(0.95) WITHIN GROUP (
                ORDER BY EXTRACT(EPOCH FROM (se.created_at - cl.login_at))
              ),
              0
            )::numeric(10,2) AS p95_seconds
            FROM connection_logs cl
            JOIN LATERAL (
              SELECT created_at
              FROM security_events
              WHERE event_type IN ('auth.password.changed', 'auth.mfa.enabled', 'auth.mfa.disabled', 'auth.face.enrolled', 'auth.qr.enrolled')
                AND created_at >= cl.login_at
              ORDER BY created_at
              LIMIT 1
            ) se ON TRUE
            WHERE cl.login_at >= NOW() - INTERVAL '7 days'
          `),
        ]);

        const users = Number(totalUsers.rows[0]?.c || 0);
        const qr = Number(usersWithQr.rows[0]?.c || 0);
        const face = Number(usersWithFace.rows[0]?.c || 0);
        const mfa = Number(usersWithMfa.rows[0]?.c || 0);
        const availability = users > 0 ? Math.round(((qr + face) / (2 * users)) * 100) : 0;

        return res.json({
          security: {
            events24h: Number(security24h.rows[0]?.c || 0),
            failedAttempts24h: Number(failed24h.rows[0]?.c || 0),
            duplicateCredentialsBlocked: Number(duplicateBlocked.rows[0]?.c || 0),
          },
          traceability: {
            usersTotal: users,
            qrEnrolledUsers: qr,
            faceEnrolledUsers: face,
            enhancedProtectionUsers: mfa,
          },
          availability: {
            logins24h: Number(logins24h.rows[0]?.c || 0),
            p95SecOpsReactionSeconds: Number(p95Login.rows[0]?.p95_seconds || 0),
            uptimeScore: availability,
          },
          generatedAt: new Date().toISOString(),
        });
      } catch (e) {
        console.error("[stats] /compliance-summary", e);
        return res.status(500).json({ message: e?.message || "compliance stats error" });
      }
    }
  );

  app.use("/api/stats", router);
}
