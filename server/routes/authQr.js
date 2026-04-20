import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { pool } from "../lib/db/pool.js";
import { loadEnv } from "../lib/config/env.js";
import { requireAuth } from "../middleware/auth.js";

const env = loadEnv();
const ADMIN_ROLES = new Set(["Super Admin", "Admin"]);

async function logSecurityEvent(req, eventType, details = {}, userId = null, actorId = null) {
  try {
    await pool.query(
      `
        INSERT INTO security_events (event_type, user_id, actor_id, ip_address, user_agent, details, created_at)
        VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
      `,
      [
        eventType,
        userId ? Number(userId) : null,
        actorId ? Number(actorId) : null,
        req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "",
        req.headers["user-agent"] || "",
        JSON.stringify(details || {}),
      ]
    );
  } catch {
    // no-op
  }
}

async function generateUniqueQrToken() {
  for (let i = 0; i < 6; i += 1) {
    const candidate = `QRT-${crypto.randomBytes(24).toString("base64url")}`;
    const { rows } = await pool.query(
      "SELECT id FROM users WHERE qr_token = $1 LIMIT 1",
      [candidate]
    );
    if (!rows.length) return candidate;
  }
  throw new Error("Unable to generate unique QR token");
}

export function registerAuthQrRoutes(app) {
  const router = express.Router();

  // Connexion par QR (EXACT MATCH ONLY)
  router.post("/qr/login-or-onboard", async (req, res) => {
    try {
      const raw = (req.body && req.body.token) || "";
      const token = String(raw).trim();

      if (!token) {
        return res.status(400).json({ message: "Le jeton QR est requis" });
      }

      // Recherche par token EXACT
      const { rows } = await pool.query(
        `
          SELECT id, email, full_name, role, login_id, teleop_code
          FROM users
          WHERE qr_token = $1
        `,
        [token]
      );

      if (rows.length) {
        const user = rows[0];
        const secret = env.JWT_SECRET;
        const tokenJwt = jwt.sign(
          { userId: user.id, role: user.role, email: user.email },
          secret,
          { expiresIn: process.env.ACCESS_TOKEN_TTL || "8h" }
        );

        // Logger chaque connexion en DB avec détails unifiés
        await pool.query(
          `INSERT INTO connection_logs 
           (user_id, user_name, user_role, ip_address, device, method, action, login_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
           ON CONFLICT DO NOTHING`,
          [
            user.id,
            user.full_name || '',
            user.role || '',
            req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '',
            req.headers['user-agent'] || '',
            'qr',
            'login'
          ]
        );

        return res.json({
          success: true,
          mode: "login",
          token: tokenJwt,
          user: {
            id: user.id,
            email: user.email,
            fullName: user.full_name,
            full_name: user.full_name,
            role: user.role,
            login_id: user.login_id,
            teleop_code: user.teleop_code,
            qr_token: token, // Since we found it via this token
          },
        });
      }

      // Si pas de match exact par token, on regarde si le token contient des infos d'auto-onboarding (Optionnel)
      // Mais ici le USER demande que les badges générés soient enregistrés.
      
      return res.status(401).json({
        message: "Badge QR non reconnu. Veuillez l'enregistrer dans votre profil.",
      });

    } catch (error) {
      console.error('[authQr] Error:', error);
      res.status(500).json({
        message: "Erreur lors du traitement du QR",
        error: error?.message
      });
    }
  });

  // Enrôlement explicite d'un QR (Profil -> Sauvegarde en BD)
  // Plus robuste : accepte ID, Email, Teleop Code ou External ID
  router.post("/qr/enroll", requireAuth, async (req, res) => {
    try {
      const { identifier } = req.body;
      if (!identifier) {
        await logSecurityEvent(req, "auth.qr.enroll_failed", { reason: "missing_identifier" }, null, req.auth?.userId);
        return res.status(400).json({ message: "L'identifiant est requis pour l'enrôlement" });
      }

      const authUserId = String(req.auth?.userId || "");
      const authRole = String(req.auth?.role || "");

      // 1. Trouver l'utilisateur pour récupérer ses infos réelles
      const { rows: userRows } = await pool.query(
        `
          SELECT id, full_name, role
          FROM users
          WHERE LOWER(CAST(id AS TEXT)) = LOWER($1)
             OR LOWER(COALESCE(login_id, '')) = LOWER($1)
             OR LOWER(COALESCE(email, '')) = LOWER($1)
             OR LOWER(COALESCE(teleop_code, '')) = LOWER($1)
             OR LOWER(COALESCE(external_id, '')) = LOWER($1)
          LIMIT 1
        `,
        [identifier]
      );

      if (!userRows.length) {
        await logSecurityEvent(req, "auth.qr.enroll_failed", { reason: "user_not_found", identifier }, null, authUserId);
        return res.status(404).json({
          message: `Utilisateur "${identifier}" non trouvé pour l'enrôlement QR`,
        });
      }

      const user = userRows[0];
      if (!ADMIN_ROLES.has(authRole) && String(user.id) !== authUserId) {
        await logSecurityEvent(req, "auth.qr.enroll_forbidden", { targetUserId: Number(user.id) }, user.id, authUserId);
        return res.status(403).json({
          message: "Vous ne pouvez enrôler que votre propre badge QR.",
        });
      }
      
      // 2. Générer un jeton QR cryptographiquement unique (pas de données perso embarquées)
      const qrToken = await generateUniqueQrToken();

      // 3. Mettre à jour l'utilisateur avec ce jeton unique
      const { rows: updatedRows } = await pool.query(
        `
          UPDATE users
          SET qr_token = $1
          WHERE id = $2
          RETURNING id, qr_token
        `,
        [qrToken, user.id]
      );
      await logSecurityEvent(req, "auth.qr.enrolled", { targetUserId: Number(user.id) }, user.id, authUserId);

      console.log(`[authQr] Successfully enrolled QR for user ${user.id} with unique token`);

      return res.status(200).json({
        success: true,
        userId: updatedRows[0].id,
        qrToken: updatedRows[0].qr_token,
        status: "enrolled",
      });
    } catch (error) {
      console.error('[authQr] Enroll Error:', error);
      
      // Gérer l'erreur de contrainte d'unicité (badge déjà utilisé par un autre ID improbable avec cette logique mais sécurité conservée)
      if (error.code === '23505') {
        await logSecurityEvent(req, "auth.qr.enroll_blocked_duplicate", { reason: "unique_violation" }, null, req.auth?.userId);
        return res.status(409).json({
          message: "Ce badge QR est déjà associé à un autre utilisateur.",
          error: "unique_violation"
        });
      }

      res.status(500).json({
        message: "Erreur lors de l'enregistrement du QR en base",
        error: error?.message
      });
    }
  });

  app.use("/api/auth", router);
}
