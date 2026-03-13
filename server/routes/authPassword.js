import express from "express";
import jwt from "jsonwebtoken";
import { pool } from "../lib/db/pool.js";

function mapRoleToPasswordCode(role) {
  if (!role) return "2";
  const normalized = String(role).toLowerCase();

  // 1 → Super Admin / Admin
  if (normalized.includes("super admin") || normalized === "admin") {
    return "1";
  }

  // 2 → Superviseur
  if (normalized.includes("superviseur")) {
    return "2";
  }

  // 4 → Téléopérateur
  if (normalized.includes("téléopérateur") || normalized.includes("teleoperateur")) {
    return "4";
  }

  // 2 → Tous les autres rôles (QC, Chef de projet, MSU, Field, DP/Scripting, etc.)
  return "2";
}

export function registerAuthPasswordRoutes(app) {
  const router = express.Router();

  // Connexion classique par identifiant + mot de passe "code rôle"
  router.post("/login", async (req, res) => {
    try {
      const { identifier, password } = req.body || {};

      // Log technique pour comprendre pourquoi certains comptes ne passent pas
      // (visible uniquement dans la console du backend)
      // eslint-disable-next-line no-console
      console.log("[authPassword] tentative", {
        identifier,
        password,
      });

      if (!identifier || !password) {
        return res
          .status(400)
          .json({ message: "identifier and password are required" });
      }

      // Rechercher l'utilisateur par identifiant "métier"
      const { rows } = await pool.query(
        `
          SELECT id, email, full_name, role, teleop_code, external_id, qr_token
          FROM users
          WHERE LOWER(CAST(id AS TEXT)) = LOWER($1)
             OR LOWER(COALESCE(external_id, '')) = LOWER($1)
             OR LOWER(COALESCE(teleop_code, '')) = LOWER($1)
             OR LOWER(COALESCE(email, '')) = LOWER($1)
          ORDER BY
            CASE
              WHEN LOWER(role) IN ('super admin','admin') THEN 0
              WHEN LOWER(role) = 'superviseur' THEN 1
              WHEN LOWER(role) IN ('téléopérateur','teleoperateur') THEN 2
              ELSE 3
            END,
            id
          LIMIT 1
        `,
        [identifier]
      );

      if (!rows.length) {
        // eslint-disable-next-line no-console
        console.log("[authPassword] aucun utilisateur trouvé pour", identifier);
        return res.status(401).json({ message: "Identifiant ou mot de passe invalide" });
      }

      const user = rows[0];

      // 1) Compatibilité éventuelle avec les anciens tests: Init@{id}
      const legacyPassword = `Init@${user.id}`;
      const isLegacyOk = String(password) === legacyPassword;

      // 2) Nouveau mapping simple basé sur le rôle
      const expectedCode = mapRoleToPasswordCode(user.role);
      const isRoleCodeOk = String(password) === expectedCode;

      // eslint-disable-next-line no-console
      console.log("[authPassword] user trouvé", {
        id: user.id,
        role: user.role,
        expectedCode,
        passwordRecu: String(password),
        legacyPassword,
        isLegacyOk,
        isRoleCodeOk,
      });

      if (!isLegacyOk && !isRoleCodeOk) {
        return res.status(401).json({ message: "Identifiant ou mot de passe invalide" });
      }

      const secret = process.env.JWT_SECRET || "dev-secret-change-me";
      const token = jwt.sign(
        {
          userId: user.id,
          role: user.role,
          email: user.email,
        },
        secret,
        {
          expiresIn: process.env.ACCESS_TOKEN_TTL || "8h",
        }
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
          'password',
          'login'
        ]
      );

      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          full_name: user.full_name,
          role: user.role,
          teleop_code: user.teleop_code,
          qr_token: user.qr_token,
        },
      });
    } catch (error) {
      return res.status(500).json({
        message: error?.message || "Failed to process password login",
        stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
      });
    }
  });

  app.use("/api/auth", router);
}
