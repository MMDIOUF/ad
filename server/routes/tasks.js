import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth } from "../middleware/auth.js";

export function registerTasksRoutes(app) {
  const router = express.Router();

  // Liste des tâches (utilisée par TADashboard)
  router.get("/", requireAuth, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const assignedTo = req.query.assignedTo;
      
      let query = `
        SELECT id, title, payload->>'description' as description, status, 
               payload->>'priority' as priority, 
               payload->>'dueDate' as due_date,
               created_at, updated_at,
               payload->>'category' as category,
               agent_locked_by,
               payload->>'estimatedHours' as estimated_hours,
               payload->>'actualHours' as actual_hours
        FROM tasks
      `;
      const params = [];

      if (assignedTo) {
        // Pour l'instant, simple filtrage si un ID est passé. 
        // Si 'me', on pourrait filtrer par l'ID de l'utilisateur connecté via JWT
        // Mais pour la compatibilité TADashboard on retourne les tâches liées au user_id si fourni
        // Dans tasks.sql, assigned_to n'existe pas encore, on va utiliser le payload ou ajouter la colonne
        // On va ajouter la colonne assigned_to lors de l'init
        query += ` WHERE assigned_to = $1 OR assigned_to IS NULL`;
        params.push(assignedTo === 'me' ? 'me_placeholder' : assignedTo);
      }

      query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
      params.push(limit);

      const { rows } = await pool.query(query, params);

      // Mapper pour correspondre à l'interface Task du frontend
      const tasks = rows.map(r => ({
        id: r.id.toString(),
        title: r.title,
        description: r.description || "",
        status: r.status,
        priority: r.priority || "medium",
        dueDate: r.due_date,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        category: r.category || "Général",
        estimatedHours: r.estimated_hours ? parseFloat(r.estimated_hours) : undefined,
        actualHours: r.actual_hours ? parseFloat(r.actual_hours) : undefined
      }));

      res.json({
        tasks,
        total: tasks.length,
        page: 1,
        limit,
        totalPages: 1
      });
    } catch (error) {
      console.error('[tasks] Error:', error);
      res.status(500).json({ message: "Erreur lors de la récupération des tâches" });
    }
  });

  router.get("/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          SELECT id, title, payload, status, assigned_to, created_at, updated_at
          FROM tasks
          WHERE id = $1
          LIMIT 1
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      const t = rows[0];
      return res.json({
        id: String(t.id),
        title: t.title,
        description: t.payload?.description || "",
        status: t.status,
        priority: t.payload?.priority || "medium",
        dueDate: t.payload?.dueDate || null,
        assignedTo: t.assigned_to || null,
        category: t.payload?.category || "Général",
        estimatedHours: t.payload?.estimatedHours ?? undefined,
        actualHours: t.payload?.actualHours ?? undefined,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur lecture tâche" });
    }
  });

  router.post("/", requireAuth, async (req, res) => {
    try {
      const { title, description, priority, dueDate, assignedTo, category, estimatedHours } = req.body || {};
      if (!title) return res.status(400).json({ message: "title requis" });
      const payload = {
        description: description || "",
        priority: priority || "medium",
        dueDate: dueDate || null,
        category: category || "Général",
        estimatedHours: estimatedHours ?? null,
      };
      const { rows } = await pool.query(
        `
          INSERT INTO tasks (title, payload, status, assigned_to, created_at, updated_at)
          VALUES ($1, $2::jsonb, 'pending', $3, NOW(), NOW())
          RETURNING id, title, status, payload, assigned_to, created_at, updated_at
        `,
        [title, JSON.stringify(payload), assignedTo || null]
      );
      const t = rows[0];
      return res.status(201).json({
        id: String(t.id),
        title: t.title,
        description: t.payload?.description || "",
        status: t.status,
        priority: t.payload?.priority || "medium",
        dueDate: t.payload?.dueDate || null,
        assignedTo: t.assigned_to || null,
        category: t.payload?.category || "Général",
        estimatedHours: t.payload?.estimatedHours ?? undefined,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur création tâche" });
    }
  });

  router.put("/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { title, description, status, priority, dueDate, assignedTo, category, estimatedHours, actualHours } = req.body || {};
      const current = await pool.query(`SELECT * FROM tasks WHERE id = $1 LIMIT 1`, [id]);
      if (!current.rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      const c = current.rows[0];
      const mergedPayload = {
        ...(c.payload || {}),
        ...(description !== undefined ? { description } : {}),
        ...(priority !== undefined ? { priority } : {}),
        ...(dueDate !== undefined ? { dueDate } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(estimatedHours !== undefined ? { estimatedHours } : {}),
        ...(actualHours !== undefined ? { actualHours } : {}),
      };
      const { rows } = await pool.query(
        `
          UPDATE tasks
          SET title = COALESCE($1, title),
              payload = $2::jsonb,
              status = COALESCE($3, status),
              assigned_to = COALESCE($4, assigned_to),
              updated_at = NOW()
          WHERE id = $5
          RETURNING id, title, status, payload, assigned_to, created_at, updated_at
        `,
        [title || null, JSON.stringify(mergedPayload), status || null, assignedTo || null, id]
      );
      const t = rows[0];
      return res.json({
        id: String(t.id),
        title: t.title,
        description: t.payload?.description || "",
        status: t.status,
        priority: t.payload?.priority || "medium",
        dueDate: t.payload?.dueDate || null,
        assignedTo: t.assigned_to || null,
        category: t.payload?.category || "Général",
        estimatedHours: t.payload?.estimatedHours ?? undefined,
        actualHours: t.payload?.actualHours ?? undefined,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur mise à jour tâche" });
    }
  });

  router.patch("/:id/status", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body || {};
      if (!status) return res.status(400).json({ message: "status requis" });
      const { rows } = await pool.query(
        `
          UPDATE tasks
          SET status = $1, updated_at = NOW()
          WHERE id = $2
          RETURNING id, title, status, payload, assigned_to, created_at, updated_at
        `,
        [status, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      const t = rows[0];
      return res.json({
        id: String(t.id),
        title: t.title,
        description: t.payload?.description || "",
        status: t.status,
        priority: t.payload?.priority || "medium",
        dueDate: t.payload?.dueDate || null,
        assignedTo: t.assigned_to || null,
        category: t.payload?.category || "Général",
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur statut tâche" });
    }
  });

  router.patch("/:id/assign", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { assignedTo } = req.body || {};
      const { rows } = await pool.query(
        `
          UPDATE tasks
          SET assigned_to = $1, updated_at = NOW()
          WHERE id = $2
          RETURNING id, title, status, payload, assigned_to, created_at, updated_at
        `,
        [assignedTo || null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      const t = rows[0];
      return res.json({
        id: String(t.id),
        title: t.title,
        description: t.payload?.description || "",
        status: t.status,
        priority: t.payload?.priority || "medium",
        dueDate: t.payload?.dueDate || null,
        assignedTo: t.assigned_to || null,
        category: t.payload?.category || "Général",
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      });
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur assignation tâche" });
    }
  });

  router.post("/:id/comments", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { content } = req.body || {};
      if (!content) return res.status(400).json({ message: "content requis" });
      const { rows } = await pool.query(
        `
          INSERT INTO task_comments (task_id, user_id, user_name, content, created_at, updated_at)
          VALUES ($1, $2, $3, $4, NOW(), NOW())
          RETURNING id::text AS id, user_id::text AS "userId", user_name AS "userName", content, created_at AS "createdAt", updated_at AS "updatedAt"
        `,
        [id, req.auth?.userId || null, req.auth?.email || req.auth?.userId || "User", content]
      );
      return res.status(201).json(rows[0]);
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur ajout commentaire" });
    }
  });

  router.delete("/:id/comments/:commentId", requireAuth, async (req, res) => {
    try {
      const { commentId } = req.params;
      await pool.query(`DELETE FROM task_comments WHERE id::text = $1`, [commentId]);
      return res.status(204).send();
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur suppression commentaire" });
    }
  });

  router.post("/:id/attachments", requireAuth, async (req, res) => {
    return res.status(501).json({ message: "Upload fichier non implémenté côté backend" });
  });

  router.delete("/:id/attachments/:attachmentId", requireAuth, async (req, res) => {
    try {
      const { attachmentId } = req.params;
      await pool.query(`DELETE FROM task_attachments WHERE id::text = $1`, [attachmentId]);
      return res.status(204).send();
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur suppression pièce jointe" });
    }
  });

  router.delete("/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const result = await pool.query(`DELETE FROM tasks WHERE id = $1`, [id]);
      if (result.rowCount === 0) return res.status(404).json({ message: "Tâche introuvable" });
      return res.status(204).send();
    } catch (error) {
      return res.status(500).json({ message: error?.message || "Erreur suppression tâche" });
    }
  });

  app.use("/api/tasks", router);
}
