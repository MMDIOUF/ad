import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { pool } from "../lib/db/pool.js";
import { loadEnv } from "../lib/config/env.js";

const env = loadEnv();

function mapRoleToPasswordCode(role) {
  if (!role) return "2";
  const normalized = String(role).toLowerCase();

  if (normalized.includes("super admin") || normalized === "admin") {
    return "1";
  }

  if (normalized.includes("superviseur")) {
    return "2";
  }

  if (normalized.includes("téléopérateur") || normalized.includes("teleoperateur")) {
    return "4";
  }

  return "2";
}

function maskIdentifier(identifier) {
  const s = String(identifier || "");
  if (s.length <= 3) return "***";
  return `${s.slice(0, 2)}…${s.slice(-1)}`;
}

export function registerAuthPasswordRoutes(app) {
  const router = express.Router();

  router.post("/login", async (req, res) => {
    try {
      const { identifier, password } = req.body || {};

      // eslint-disable-next-line no-console
      console.log("[authPassword] tentative", { identifier: maskIdentifier(identifier) });

      if (!identifier || !password) {
        return res
          .status(400)
          .json({ message: "identifier and password are required" });
      }

      const { rows } = await pool.query(
        `
          SELECT id, email, full_name, role, teleop_code, external_id, qr_token, password_hash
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
        console.log("[authPassword] aucun utilisateur pour", maskIdentifier(identifier));
        return res.status(401).json({ message: "Identifiant ou mot de passe invalide" });
      }

      const user = rows[0];
      const hash = user.password_hash ? String(user.password_hash).trim() : "";

      const legacyPassword = `Init@${user.id}`;
      const isLegacyOk = String(password) === legacyPassword;

      const expectedCode = mapRoleToPasswordCode(user.role);
      const isRoleCodeOk = String(password) === expectedCode;

      let passwordOk = false;

      if (hash) {
        try {
          passwordOk = await bcrypt.compare(String(password), hash);
        } catch {
          passwordOk = false;
        }
      } else {
        passwordOk = isLegacyOk || isRoleCodeOk;
      }

      // eslint-disable-next-line no-console
      console.log("[authPassword] user trouvé", {
        id: user.id,
        role: user.role,
        hasPasswordHash: Boolean(hash),
        legacyFallback: !hash,
      });

      if (!passwordOk) {
        return res.status(401).json({ message: "Identifiant ou mot de passe invalide" });
      }

      const secret = env.JWT_SECRET;
      const token = jwt.sign(
        {
          userId: user.id,
          role: user.role,
          email: user.email,
        },
        secret,
        {
          expiresIn: env.ACCESS_TOKEN_TTL,
        }
      );

      try {
        await pool.query(
          `INSERT INTO connection_logs
           (user_id, user_name, user_role, ip_address, device, method, action, login_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [
            user.id,
            user.full_name || "",
            user.role || "",
            req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "",
            req.headers["user-agent"] || "",
            "password",
            "login",
          ]
        );
      } catch (logErr) {
        // eslint-disable-next-line no-console
        console.warn("[authPassword] journal connexion ignoré:", logErr?.message || logErr);
      }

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
