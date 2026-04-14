import express from "express";
import jwt from "jsonwebtoken";
import { pool } from "../lib/db/pool.js";
import { loadEnv } from "../lib/config/env.js";
import { requireAuth } from "../middleware/auth.js";

const env = loadEnv();
const ADMIN_ROLES = new Set(["Super Admin", "Admin"]);

function parseDescriptor(input) {
  if (!Array.isArray(input)) {
    throw new Error("descriptor must be an array of numbers");
  }
  return input.map((v) => Number(v));
}

function euclideanDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return Number.POSITIVE_INFINITY;
  }
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

async function findBestMatch(descriptor, threshold = 0.6) {
  const { rows } = await pool.query(
    `
      SELECT id, facial_descriptor
      FROM users
      WHERE facial_descriptor IS NOT NULL
    `
  );

  let best = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const row of rows) {
    try {
      const stored = JSON.parse(row.facial_descriptor);
      const d = euclideanDistance(descriptor, stored);
      if (d < bestDistance) {
        bestDistance = d;
        best = row;
      }
    } catch {
      // ignore bad rows
    }
  }

  if (!best || bestDistance > threshold) return null;
  return { userId: best.id, distance: bestDistance };
}

export function registerAuthBioRoutes(app) {
  const router = express.Router();

  // Connexion par visage (login + auto-onboarding si identifiant fourni)
  router.post("/face/login-or-onboard", async (req, res) => {
    try {
      const { descriptor, identifier } = req.body || {};
      const parsed = parseDescriptor(descriptor);

      const match = await findBestMatch(parsed);
      if (match) {
        const { rows } = await pool.query(
          `
            SELECT id, email, full_name, role, teleop_code
            FROM users
            WHERE id = $1
          `,
          [match.userId]
        );

        const existingUser = rows[0];
        if (!existingUser) {
          return res.status(404).json({ message: "Matched user not found" });
        }

        const secret = env.JWT_SECRET;
        const token = jwt.sign(
          {
            userId: existingUser.id,
            role: existingUser.role,
            email: existingUser.email,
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
            existingUser.id,
            existingUser.full_name || '',
            existingUser.role || '',
            req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '',
            req.headers['user-agent'] || '',
            'face',
            'login'
          ]
        );

        return res.json({
          success: true,
          mode: "login",
          token,
          user: {
            id: existingUser.id,
            email: existingUser.email,
            fullName: existingUser.full_name,
            full_name: existingUser.full_name,
            role: existingUser.role,
            teleop_code: existingUser.teleop_code,
            face_registered: true,
          },
        });
      }

      if (!identifier) {
        return res.status(400).json({
          message:
            "No matching user and no identifier provided for onboarding",
        });
      }

      const jsonDescriptor = JSON.stringify(parsed);

      const { rows } = await pool.query(
        `
          UPDATE users
          SET facial_descriptor = $1
          WHERE LOWER(CAST(id AS TEXT)) = LOWER($2)
             OR LOWER(COALESCE(email, '')) = LOWER($2)
             OR LOWER(COALESCE(teleop_code, '')) = LOWER($2)
             OR LOWER(COALESCE(external_id, '')) = LOWER($2)
          RETURNING id, email, full_name, role, teleop_code
        `,
        [jsonDescriptor, identifier]
      );

      if (!rows.length) {
        return res.status(404).json({
          message:
            "No user found for identifier to onboard facial descriptor",
        });
      }

      const user = rows[0];
      const secret = env.JWT_SECRET;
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
          'face',
          'login'
        ]
      );

      return res.status(201).json({
        success: true,
        mode: "onboard",
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          full_name: user.full_name,
          role: user.role,
          teleop_code: user.teleop_code,
          face_registered: true,
        },
      });
    } catch (error) {
      res.status(500).json({
        message: error?.message || "Failed to process facial auth",
        stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
      });
    }
  });

  // Enrôlement explicite du visage pour un utilisateur connu (profil / sécurité)
  router.post("/face/enroll", requireAuth, async (req, res) => {
    try {
      const { descriptor, identifier } = req.body || {};
      const parsed = parseDescriptor(descriptor);

      const authUserId = String(req.auth?.userId || "");
      const authRole = String(req.auth?.role || "");

      if (!identifier) {
        return res.status(400).json({ message: "identifier is required to enroll face" });
      }

      const { rows: targetRows } = await pool.query(
        `
          SELECT id
          FROM users
          WHERE LOWER(CAST(id AS TEXT)) = LOWER($1)
             OR LOWER(COALESCE(email, '')) = LOWER($1)
             OR LOWER(COALESCE(teleop_code, '')) = LOWER($1)
             OR LOWER(COALESCE(external_id, '')) = LOWER($1)
        `,
        [identifier]
      );

      if (!targetRows.length) {
        return res.status(404).json({
          message: "No user found for identifier to enroll facial descriptor",
        });
      }

      const targetUserId = String(targetRows[0].id);

      if (!ADMIN_ROLES.has(authRole) && targetUserId !== authUserId) {
        return res.status(403).json({
          message: "You can only enroll face data for your own account",
        });
      }

      const jsonDescriptor = JSON.stringify(parsed);
      await pool.query(
        `
          UPDATE users
          SET facial_descriptor = $1
          WHERE id = $2
        `,
        [jsonDescriptor, targetUserId]
      );

      return res.status(200).json({
        userId: Number(targetUserId),
        status: "enrolled",
        message: "Profil facial enregistré avec succès.",
      });
    } catch (error) {
      res.status(500).json({
        message: error?.message || "Failed to enroll facial descriptor",
        stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
      });
    }
  });

  app.use("/api/auth", router);
}
