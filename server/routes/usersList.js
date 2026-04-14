import express from "express";
import bcrypt from "bcrypt";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const ADMIN_ROLES = ["Super Admin", "Admin"];

function mapUserRow(r) {
  return {
    id: String(r.id),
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

  router.get("/", requireAuth, requireRoles(ADMIN_ROLES), async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `
        SELECT id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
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
          SELECT id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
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
          SELECT id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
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
          SELECT id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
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
      const { email, password, fullName, role } = req.body || {};
      if (!email || !password || !fullName || !role) {
        return res.status(400).json({ message: "email, password, fullName et role sont requis" });
      }
      const passwordHash = await bcrypt.hash(String(password), 10);
      const { rows } = await pool.query(
        `
          INSERT INTO users (email, full_name, role, password_hash, created_at, updated_at)
          VALUES ($1, $2, $3, $4, NOW(), NOW())
          RETURNING id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
        `,
        [email, fullName, role, passwordHash]
      );
      return res.status(201).json(mapUserRow(rows[0]));
    } catch (e) {
      if (e?.code === "23505") return res.status(409).json({ message: "Email déjà utilisé" });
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
          RETURNING id::text AS id, email, full_name AS "fullName", role, created_at AS "createdAt", updated_at AS "updatedAt"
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
