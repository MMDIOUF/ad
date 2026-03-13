import express from "express";
import jwt from "jsonwebtoken";
import { pool } from "../lib/db/pool.js";

export function registerAuthQrRoutes(app) {
  const router = express.Router();

  // Initialisation : s'assurer que qr_token est unique pour éviter les collisions
  (async () => {
    try {
      await pool.query('ALTER TABLE users ADD CONSTRAINT unique_qr_token UNIQUE (qr_token)').catch(() => {});
    } catch (e) {}
  })();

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
          SELECT id, email, full_name, role, teleop_code
          FROM users
          WHERE qr_token = $1
        `,
        [token]
      );

      if (rows.length) {
        const user = rows[0];
        const secret = process.env.JWT_SECRET || "dev-secret-change-me";
        const tokenJwt = jwt.sign(
          { userId: user.id, role: user.role, email: user.email },
          secret,
          { expiresIn: process.env.ACCESS_TOKEN_TTL || "8h" }
        );

        // Logger chaque connexion en DB avec détails unifiés
        await pool.query(
          `INSERT INTO connection_logs (user_id, user_name, user_role, ip_address, device, login_at, method, action)
           VALUES ($1, $2, $3, $4, $5, NOW(), $6, 'login')`,
          [
            user.id,
            user.full_name || user.id,
            user.role || 'User',
            req.headers['x-forwarded-for'] || req.socket.remoteAddress,
            req.headers['user-agent'],
            'qr'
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
  router.post("/qr/enroll", async (req, res) => {
    let identifier = "";
    let token = "";
    try {
      const rawToken = (req.body && req.body.token) || "";
      identifier = String((req.body && req.body.identifier) || "").trim();
      token = String(rawToken).trim();

      if (!identifier) {
        return res.status(400).json({ message: "L'identifiant est requis pour l'enrôlement" });
      }
      if (!token) {
        return res.status(400).json({ message: "Le jeton est requis pour l'enrôlement" });
      }

      // Recherche flexible comme dans authPassword.js
      const { rows } = await pool.query(
        `
          UPDATE users
          SET qr_token = $1
          WHERE id = $2
             OR LOWER(CAST(id AS TEXT)) = LOWER($2)
             OR LOWER(COALESCE(email, '')) = LOWER($2)
             OR LOWER(COALESCE(teleop_code, '')) = LOWER($2)
             OR LOWER(COALESCE(external_id, '')) = LOWER($2)
          RETURNING id, qr_token
        `,
        [token, identifier]
      );

      if (!rows.length) {
        console.warn(`[authQr] Enroll failed: no user found for identifier "${identifier}"`);
        return res.status(404).json({
          message: `Utilisateur "${identifier}" non trouvé pour l'enrôlement QR`,
        });
      }

      console.log(`[authQr] Successfully enrolled QR for user ${rows[0].id}`);

      return res.status(200).json({
        success: true,
        userId: rows[0].id,
        status: "enrolled",
      });
    } catch (error) {
      console.error('[authQr] Enroll Error:', error);
      res.status(500).json({
        message: "Erreur lors de l'enregistrement du QR en base",
        error: error?.message,
        detail: error?.detail,
        stack: error?.stack,
        context: { identifier, tokenLength: token?.length }
      });
    }
  });

  app.use("/api/auth", router);
}
