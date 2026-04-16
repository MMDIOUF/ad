import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { pool } from "../lib/db/pool.js";
import { loadEnv } from "../lib/config/env.js";
import { requireAuth } from "../middleware/auth.js";

const env = loadEnv();

function mapRoleToPasswordCode(role) {
  if (!role) return "2";
  const raw = String(role);
  const normalized = raw.toLowerCase();

  // DGAP role codes (référentiel interne)
  if (raw === "DGAP-DIR" || raw.startsWith("DGAP-DC-")) return "1";
  if (raw === "DGAP-INS" || raw.startsWith("DRAP-") || raw.startsWith("ETS-")) return "2";
  if (raw.startsWith("DGAP-") && !raw.startsWith("DGAP-DC-") && raw !== "DGAP-DIR" && raw !== "DGAP-INS") return "3";

  if (normalized.includes("super admin") || normalized === "admin") {
    return "1";
  }

  if (normalized.includes("superviseur") || normalized.includes("chef de projet") || normalized.includes("quality control")) {
    return "2";
  }

  if (normalized.includes("téléopérateur") || normalized.includes("teleoperateur") || normalized === "ta") {
    return "3";
  }

  return "2";
}

function maskIdentifier(identifier) {
  const s = String(identifier || "");
  if (s.length <= 3) return "***";
  return `${s.slice(0, 2)}…${s.slice(-1)}`;
}

function looksLikeBcryptHash(value) {
  const s = String(value || "").trim();
  return s.startsWith("$2a$") || s.startsWith("$2b$") || s.startsWith("$2y$");
}

function stripAccents(s) {
  try {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return String(s || "");
  }
}

function toSlugToken(s) {
  return stripAccents(String(s || ""))
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "");
}

function rankCodeForRole(role) {
  const raw = String(role || "");
  const r = raw.toLowerCase();

  // DGAP role codes
  if (raw === "DGAP-DIR" || raw.startsWith("DGAP-DC-")) return "TM";
  if (raw === "DGAP-INS") return "N1";
  if (raw.startsWith("DRAP-")) return "DRAP";
  if (raw.startsWith("ETS-")) return "ETS";
  if (raw.startsWith("DGAP-")) return "OP";

  // legacy
  if (r.includes("super admin") || r === "admin") return "TM"; // Top Management
  if (r.includes("superviseur") || r.includes("chef de projet") || r.includes("quality control")) return "N1";
  if (r.includes("téléopérateur") || r.includes("teleoperateur") || r === "ta") return "OP";
  return "AG";
}

function codeSegmentForRole(role) {
  const raw = String(role || "").trim();
  if (!raw) return "AGT";
  if (raw === "DGAP-DIR") return "DIR";
  if (raw.startsWith("DGAP-DC-")) return raw.split("DGAP-DC-")[1] || "DC";
  if (raw.startsWith("DGAP-")) return (raw.split("DGAP-")[1] || "AGT").slice(0, 6);
  if (raw.startsWith("DRAP-")) return raw.split("DRAP-")[1] || "DRAP";
  if (raw.startsWith("ETS-")) return raw.split("ETS-")[1] || "ETS";
  return toSlugToken(raw).slice(0, 6) || "AGT";
}

function initialsFromFullName(fullName) {
  const parts = stripAccents(String(fullName || ""))
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "USER";
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  const token = `${first[0] || ""}${last[0] || ""}`.toUpperCase();
  return token.replace(/[^A-Z]/g, "") || "USER";
}

async function ensureProfessionalMatricule(userRow, req) {
  try {
    const existing = String(userRow.external_id || "").trim();
    if (existing) return existing;

    const level = rankCodeForRole(userRow.role); // TM / N1 / DRAP / ETS / OP / AG
    const code = codeSegmentForRole(userRow.role); // DIR / RH / SEC / ...
    const baseNum = String(userRow.id || "").replace(/[^0-9]/g, "");
    const suffixSeed = baseNum ? baseNum.slice(-4).padStart(4, "0") : String(Math.floor(Math.random() * 10000)).padStart(4, "0");
    const base = `DGAP-${level}-${code}-${suffixSeed}`;

    let candidate = base;
    for (let i = 0; i < 50; i++) {
      const { rowCount } = await pool.query(
        `SELECT 1 FROM users WHERE external_id IS NOT NULL AND LOWER(external_id) = LOWER($1) AND CAST(id AS TEXT) <> CAST($2 AS TEXT) LIMIT 1`,
        [candidate, String(userRow.id)]
      );
      if (!rowCount) break;
      candidate = `${base}-${String(i + 1).padStart(2, "0")}`;
    }

    await pool.query(`UPDATE users SET external_id = $1, updated_at = NOW() WHERE CAST(id AS TEXT) = CAST($2 AS TEXT)`, [
      candidate,
      String(userRow.id),
    ]);
    await logSecurityEvent(req, "auth.matricule.assigned", { externalId: candidate, level, code }, userRow.id, userRow.id);
    return candidate;
  } catch {
    return String(userRow.external_id || "").trim() || "";
  }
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
          SELECT id, email, full_name, role, login_id, teleop_code, external_id, qr_token, password_hash, mfa_enabled
          FROM users
          WHERE LOWER(CAST(id AS TEXT)) = LOWER($1)
             OR LOWER(COALESCE(login_id, '')) = LOWER($1)
             OR LOWER(COALESCE(email, '')) = LOWER($1)
             OR LOWER(COALESCE(external_id, '')) = LOWER($1)
             OR LOWER(COALESCE(teleop_code, '')) = LOWER($1)
          ORDER BY
            CASE
              WHEN LOWER(CAST(id AS TEXT)) = LOWER($1) THEN 0
              WHEN LOWER(COALESCE(login_id, '')) = LOWER($1) THEN 1
              WHEN LOWER(COALESCE(email, '')) = LOWER($1) THEN 2
              WHEN LOWER(COALESCE(external_id, '')) = LOWER($1) THEN 3
              WHEN LOWER(COALESCE(teleop_code, '')) = LOWER($1) THEN 4
              ELSE 9
            END,
            CASE
              WHEN LOWER(role) IN ('super admin','admin') THEN 0
              WHEN LOWER(role) = 'superviseur' THEN 1
              WHEN LOWER(role) IN ('téléopérateur','teleoperateur') THEN 2
              ELSE 3
            END,
            id
        `,
        [identifier]
      );

      if (!rows.length) {
        // eslint-disable-next-line no-console
        console.log("[authPassword] aucun utilisateur pour", maskIdentifier(identifier));
        await logSecurityEvent(req, "auth.password.login_failed", { reason: "user_not_found", identifier: maskIdentifier(identifier) });
        return res.status(401).json({ message: "Identifiant ou mot de passe invalide" });
      }

      const uniqueIds = Array.from(new Set(rows.map((r) => String(r.id))));
      if (uniqueIds.length > 1) {
        await logSecurityEvent(req, "auth.password.login_failed", { reason: "ambiguous_identifier", identifier: maskIdentifier(identifier), matches: uniqueIds.slice(0, 5) });
        return res.status(409).json({
          message: "Identifiant ambigu. Utilisez l'ID exact.",
          matches: uniqueIds.slice(0, 5),
        });
      }

      const user = rows[0];
      const professionalMatricule = await ensureProfessionalMatricule(user, req);
      const hash = user.password_hash ? String(user.password_hash).trim() : "";

      const legacyPassword = `Init@${user.id}`;
      const isLegacyOk = String(password) === legacyPassword;

      const expectedCode = mapRoleToPasswordCode(user.role);
      const isRoleCodeOk = String(password) === expectedCode;

      let passwordOk = false;

      if (hash) {
        if (looksLikeBcryptHash(hash)) {
          try {
            passwordOk = await bcrypt.compare(String(password), hash);
          } catch {
            passwordOk = false;
          }
        } else {
          // Migration douce: si un mot de passe legacy (non-bcrypt) est stocké, on l'accepte 1 fois
          // puis on le remplace immédiatement par un hash bcrypt.
          passwordOk = String(password) === hash;
          if (passwordOk) {
            try {
              const newHash = await bcrypt.hash(String(password), 12);
              await pool.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [newHash, user.id]);
              await logSecurityEvent(req, "auth.password.migrated_hash", { from: "legacy_non_bcrypt" }, user.id, user.id);
            } catch {
              // si la migration échoue, on garde quand même la connexion (éviter de bloquer)
            }
          }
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
        await logSecurityEvent(req, "auth.password.login_failed", { reason: "invalid_password", userId: user.id }, user.id);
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
          login_id: user.login_id,
          teleop_code: user.teleop_code,
          external_id: professionalMatricule || user.external_id,
          qr_token: user.qr_token,
          mfaEnabled: !!user.mfa_enabled,
        },
      });
    } catch (error) {
      return res.status(500).json({
        message: error?.message || "Failed to process password login",
        stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
      });
    }
  });

  router.post("/password/change", requireAuth, async (req, res) => {
    try {
      const userId = String(req.auth?.userId || "");
      const { currentPassword, newPassword } = req.body || {};
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Mot de passe actuel et nouveau mot de passe requis." });
      }
      if (String(newPassword).length < 8) {
        return res.status(400).json({ message: "Le nouveau mot de passe doit contenir au moins 8 caractères." });
      }

      const { rows } = await pool.query(
        `SELECT id, password_hash FROM users WHERE id = $1 LIMIT 1`,
        [userId]
      );
      if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable." });

      const user = rows[0];
      const hash = user.password_hash ? String(user.password_hash).trim() : "";
      let currentOk = false;
      if (hash) {
        if (looksLikeBcryptHash(hash)) {
          currentOk = await bcrypt.compare(String(currentPassword), hash);
        } else {
          currentOk = String(currentPassword) === hash;
        }
      } else {
        const legacyPassword = `Init@${user.id}`;
        currentOk = String(currentPassword) === legacyPassword;
      }
      if (!currentOk) {
        await logSecurityEvent(req, "auth.password.change_failed", { reason: "wrong_current_password" }, userId, userId);
        return res.status(401).json({ message: "Mot de passe actuel incorrect." });
      }

      const newHash = await bcrypt.hash(String(newPassword), 12);
      await pool.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [newHash, userId]);
      await logSecurityEvent(req, "auth.password.changed", {}, userId, userId);
      return res.json({ success: true, message: "Mot de passe mis à jour avec succès." });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Impossible de modifier le mot de passe." });
    }
  });

  router.post("/mfa/toggle", requireAuth, async (req, res) => {
    try {
      const userId = String(req.auth?.userId || "");
      const enabled = Boolean(req.body?.enabled);
      await pool.query(`UPDATE users SET mfa_enabled = $1, updated_at = NOW() WHERE id = $2`, [enabled, userId]);
      await logSecurityEvent(req, enabled ? "auth.mfa.enabled" : "auth.mfa.disabled", {}, userId, userId);
      return res.json({ success: true, mfaEnabled: enabled, message: enabled ? "Protection renforcée activée." : "Protection renforcée désactivée." });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Impossible de modifier la protection renforcée." });
    }
  });

  app.use("/api/auth", router);
}
