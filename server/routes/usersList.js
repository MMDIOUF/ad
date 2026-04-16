import express from "express";
import bcrypt from "bcrypt";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const ADMIN_ROLES = ["Super Admin", "Admin", "DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN"];
const PROJECT_ASSIGNMENT_ROLES = [
  ...ADMIN_ROLES,
  "DGAP-INS",
  "DGAP-CON",
  "DGAP-SUR",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
];

const DGAP_PROJECT_LEAD_ROLES = [
  "DGAP-DIR",
  "DGAP-DC-AJ",
  "DGAP-DC-RH",
  "DGAP-DC-SEC",
  "DGAP-DC-RS",
  "DGAP-DC-FIN",
  "DRAP-DIR",
  "ETS-DIR",
  "ETS-ADJ",
];
const DGAP_CONTROL_ROLES = ["DGAP-INS", "DGAP-CON", "DGAP-SUR", "DRAP-OFF", "ETS-CC"];
const DGAP_SUPERVISION_ROLES = ["DGAP-SUR", "DRAP-DIR", "DRAP-OFF", "ETS-DIR", "ETS-ADJ"];

function stripAccents(s) {
  try {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } catch {
    return String(s || "");
  }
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

function rankCodeForRole(role) {
  const r = String(role || "").toLowerCase();
  if (r.includes("super admin") || r === "admin") return "TM";
  if (r.includes("superviseur") || r.includes("chef de projet") || r.includes("quality control")) return "N1";
  if (r.includes("téléopérateur") || r.includes("teleoperateur") || r === "ta") return "OP";
  return "AG";
}

async function generateUniqueExternalId({ id, fullName, role }) {
  const rank = rankCodeForRole(role);
  const initials = initialsFromFullName(fullName);
  const baseNum = String(id || "").replace(/[^0-9]/g, "");
  const suffixSeed = baseNum ? baseNum.slice(-3).padStart(3, "0") : String(Math.floor(Math.random() * 1000)).padStart(3, "0");
  const base = `DGAP-${rank}-${initials}-${suffixSeed}`;

  let candidate = base;
  for (let i = 0; i < 50; i++) {
    const { rowCount } = await pool.query(
      `SELECT 1 FROM users WHERE external_id IS NOT NULL AND LOWER(external_id) = LOWER($1) AND CAST(id AS TEXT) <> CAST($2 AS TEXT) LIMIT 1`,
      [candidate, String(id)]
    );
    if (!rowCount) break;
    candidate = `${base}-${String(i + 1).padStart(2, "0")}`;
  }
  return candidate;
}

function mapUserRow(r) {
  return {
    id: String(r.id),
    loginId: r.loginId || r.login_id || `dgap-${String(r.id).toLowerCase()}`,
    email: r.email || "",
    fullName: r.fullName || "",
    full_name: r.fullName || "",
    role: r.role || "Téléopérateur",
    status: "active",
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
    lastLogin: null,
  };
}

export function registerUsersListRoutes(app) {
  const router = express.Router();

  router.get("/assignable", requireAuth, requireRoles(PROJECT_ASSIGNMENT_ROLES), async (_req, res) => {
    try {
      const roleSet = new Set([...DGAP_PROJECT_LEAD_ROLES, ...DGAP_CONTROL_ROLES, ...DGAP_SUPERVISION_ROLES]);
      const { rows } = await pool.query(
        `
          SELECT id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
          FROM users
          WHERE role = ANY($1::text[])
          ORDER BY full_name ASC, created_at DESC NULLS LAST
          LIMIT 2000
        `,
        [Array.from(roleSet)]
      );
      return res.json(rows.map(mapUserRow));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "assignable users error" });
    }
  });

  router.get("/", requireAuth, requireRoles(ADMIN_ROLES), async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `
        SELECT id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
        FROM users
        ORDER BY created_at DESC NULLS LAST, id DESC
        LIMIT 1000
        `
      );
      return res.json(rows.map(mapUserRow));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "users list error" });
    }
  });

  router.get("/search", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const q = String(req.query.q || "").trim();
      if (!q) return res.json([]);
      const { rows } = await pool.query(
        `
          SELECT id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
          FROM users
          WHERE LOWER(COALESCE(email, '')) LIKE LOWER($1)
             OR LOWER(COALESCE(full_name, '')) LIKE LOWER($1)
             OR LOWER(COALESCE(role, '')) LIKE LOWER($1)
          ORDER BY created_at DESC NULLS LAST
          LIMIT 100
        `,
        [`%${q}%`]
      );
      return res.json(rows.map(mapUserRow));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "users search error" });
    }
  });

  router.get("/role/:role", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { role } = req.params;
      const { rows } = await pool.query(
        `
          SELECT id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
          FROM users
          WHERE LOWER(COALESCE(role, '')) = LOWER($1)
          ORDER BY created_at DESC NULLS LAST
        `,
        [role]
      );
      return res.json(rows.map(mapUserRow));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "users by role error" });
    }
  });

  router.get("/:id", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          SELECT id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
          FROM users
          WHERE CAST(id AS TEXT) = $1
          LIMIT 1
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.json(mapUserRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user get error" });
    }
  });

  router.post("/", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { email, password, fullName, role, teleopCode, externalId } = req.body || {};
      if (!fullName || !role) {
        return res.status(400).json({ message: "fullName et role sont requis" });
      }
      // Mot de passe "code" par niveau: 1=Top Management, 2=N-1, 3=Opérationnel
      // Si aucun password n'est fourni, on laisse password_hash NULL pour activer la règle côté login.
      const passwordHash = password ? await bcrypt.hash(String(password), 10) : null;
      const { rows } = await pool.query(
        `
          INSERT INTO users (email, full_name, role, teleop_code, external_id, password_hash, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
          RETURNING id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
        `,
        [email || null, fullName, role, teleopCode || null, externalId || null, passwordHash]
      );
      const created = rows[0];
      // Assigner un matricule pro (external_id) si absent
      try {
        const id = created?.id;
        const ext = externalId || null;
        if (id && !ext) {
          const newExternalId = await generateUniqueExternalId({ id, fullName, role });
          await pool.query(`UPDATE users SET external_id = $1, updated_at = NOW() WHERE CAST(id AS TEXT) = $2`, [newExternalId, id]);
        }
      } catch {}
      // Assigner un login_id DGAP = "dgap-<teleop_code>" (fallback sur id numérique)
      try {
        if (created?.id) {
          const slug = teleopCode ? String(teleopCode).toLowerCase().trim() : String(created.id).toLowerCase();
          const computedLoginId = `dgap-${slug}`;
          await pool.query(
            `UPDATE users SET login_id = COALESCE(NULLIF(login_id, ''), $1), updated_at = NOW() WHERE CAST(id AS TEXT) = $2`,
            [computedLoginId, String(created.id)]
          );
        }
      } catch {}
      // Re-lire la ligne complète
      const reread = await pool.query(
        `SELECT id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt" FROM users WHERE CAST(id AS TEXT) = $1 LIMIT 1`,
        [created.id]
      );
      return res.status(201).json(mapUserRow(reread.rows[0] || created));
    } catch (e) {
      if (e?.code === "23505") return res.status(409).json({ message: "Conflit d'unicité (email/teleop_code/external_id)" });
      return res.status(500).json({ message: e?.message || "user create error" });
    }
  });

  router.put("/:id", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { email, fullName, role } = req.body || {};
      const { rows } = await pool.query(
        `
          UPDATE users
          SET email = COALESCE($1, email),
              full_name = COALESCE($2, full_name),
              role = COALESCE($3, role),
              updated_at = NOW()
          WHERE CAST(id AS TEXT) = $4
          RETURNING id::text AS id, login_id AS "loginId", email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
        `,
        [email || null, fullName || null, role || null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.json(mapUserRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user update error" });
    }
  });

  router.patch("/:id/status", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body || {};
      if (!["active", "inactive", "pending"].includes(String(status || ""))) {
        return res.status(400).json({ message: "status invalide" });
      }
      const { rows } = await pool.query(
        `
          SELECT id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
          FROM users
          WHERE CAST(id AS TEXT) = $1
          LIMIT 1
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.json({ ...mapUserRow(rows[0]), status });
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user status error" });
    }
  });

  router.patch("/:id/role", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body || {};
      if (!role) return res.status(400).json({ message: "role requis" });
      const { rows } = await pool.query(
        `
          UPDATE users
          SET role = $1, updated_at = NOW()
          WHERE CAST(id AS TEXT) = $2
          RETURNING id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
        `,
        [role, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.json(mapUserRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user role error" });
    }
  });

  router.post("/:id/reset-password", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body || {};
      if (!newPassword || String(newPassword).length < 6) {
        return res.status(400).json({ message: "newPassword invalide" });
      }
      const passwordHash = await bcrypt.hash(String(newPassword), 10);
      const result = await pool.query(
        `
          UPDATE users
          SET password_hash = $1, updated_at = NOW()
          WHERE CAST(id AS TEXT) = $2
        `,
        [passwordHash, id]
      );
      if (result.rowCount === 0) return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.status(204).send();
    } catch (e) {
      return res.status(500).json({ message: e?.message || "password reset error" });
    }
  });

  router.delete("/:id", requireAuth, requireRoles(ADMIN_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const result = await pool.query(`DELETE FROM users WHERE CAST(id AS TEXT) = $1`, [id]);
      if (result.rowCount === 0) return res.status(404).json({ message: "Utilisateur introuvable" });
      return res.status(204).send();
    } catch (e) {
      return res.status(500).json({ message: e?.message || "user delete error" });
    }
  });

  app.use("/api/users", router);
}
