import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { pool } from "../lib/db/pool.js";
import { loadEnv } from "../lib/config/env.js";
import { requireAuth } from "../middleware/auth.js";

const env = loadEnv();
const ADMIN_ROLES = new Set(["Super Admin", "Admin"]);
const FACE_DUPLICATE_THRESHOLD = 0.45;
const FACE_ENCRYPTION_PREFIX = "enc:v1:";

function getFaceEncryptionKey() {
  const raw = String(env.FACE_DESCRIPTOR_KEY || env.JWT_SECRET || "");
  return crypto.createHash("sha256").update(raw).digest();
}

function encryptDescriptor(descriptorArray) {
  const iv = crypto.randomBytes(12);
  const key = getFaceEncryptionKey();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const payload = Buffer.from(JSON.stringify(descriptorArray), "utf8");
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${FACE_ENCRYPTION_PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

function decodeStoredDescriptor(storedValue) {
  if (!storedValue) return null;
  const raw = String(storedValue);
  if (!raw.startsWith(FACE_ENCRYPTION_PREFIX)) {
    return JSON.parse(raw);
  }
  const data = raw.slice(FACE_ENCRYPTION_PREFIX.length);
  const [ivB64, tagB64, payloadB64] = data.split(".");
  if (!ivB64 || !tagB64 || !payloadB64) {
    throw new Error("Invalid encrypted descriptor format");
  }
  const key = getFaceEncryptionKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payloadB64, "base64url")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8"));
}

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
      const stored = decodeStoredDescriptor(row.facial_descriptor);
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

async function findConflictingFaceOwner(descriptor, excludedUserId) {
  const { rows } = await pool.query(
    `
      SELECT id, facial_descriptor
      FROM users
      WHERE facial_descriptor IS NOT NULL
        AND id <> $1
    `,
    [Number(excludedUserId)]
  );

  let conflictingUserId = null;
  let conflictingDistance = Number.POSITIVE_INFINITY;

  for (const row of rows) {
    try {
      const stored = decodeStoredDescriptor(row.facial_descriptor);
      const d = euclideanDistance(descriptor, stored);
      if (d < conflictingDistance) {
        conflictingDistance = d;
        conflictingUserId = row.id;
      }
    } catch {
      // ignore malformed descriptors
    }
  }

  if (!conflictingUserId || conflictingDistance > FACE_DUPLICATE_THRESHOLD) {
    return null;
  }
  return { userId: conflictingUserId, distance: conflictingDistance };
}

export function registerAuthBioRoutes(app) {
  const router = express.Router();

  // Connexion par visage (login only - no implicit onboarding)
  router.post("/face/login-or-onboard", async (req, res) => {
    try {
      const { descriptor } = req.body || {};
      const parsed = parseDescriptor(descriptor);

      const match = await findBestMatch(parsed);
      if (match) {
        const { rows } = await pool.query(
          `
            SELECT id, email, full_name, role, login_id, teleop_code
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
            login_id: existingUser.login_id,
            teleop_code: existingUser.teleop_code,
            face_registered: true,
          },
        });
      }

      await logSecurityEvent(req, "auth.face.login_failed", { reason: "no_match" });
      return res.status(401).json({
        needsIdentifier: true,
        mode: "needs_identifier",
        message:
          "Visage non reconnu. Enregistrez votre Face ID depuis votre profil.",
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
             OR LOWER(COALESCE(login_id, '')) = LOWER($1)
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

      const conflict = await findConflictingFaceOwner(parsed, targetUserId);
      if (conflict) {
        await logSecurityEvent(
          req,
          "auth.face.enroll_blocked_duplicate",
          { targetUserId: Number(targetUserId), conflictingUserId: Number(conflict.userId), distance: conflict.distance },
          targetUserId,
          authUserId
        );
        return res.status(409).json({
          message: "Ce visage est deja associe a un autre profil.",
          error: "face_already_assigned",
        });
      }

      const encryptedDescriptor = encryptDescriptor(parsed);
      await pool.query(
        `
          UPDATE users
          SET facial_descriptor = $1
          WHERE id = $2
        `,
        [encryptedDescriptor, targetUserId]
      );
      await logSecurityEvent(req, "auth.face.enrolled", { targetUserId: Number(targetUserId) }, targetUserId, authUserId);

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
