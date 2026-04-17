import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth } from "../middleware/auth.js";

// Mapper une ligne SQL vers l'interface Task du frontend
function mapTask(r) {
  return {
    id: String(r.id),
    title: r.title,
    description: r.description || r.payload?.description || "",
    status: r.status,
    priority: r.priority || r.payload?.priority || "medium",
    dueDate: r.due_date || r.payload?.dueDate || null,
    projectId: r.project_id ? String(r.project_id) : undefined,
    assignedTo: r.assigned_to ? String(r.assigned_to) : undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    category: r.category || r.payload?.category || "Général",
    estimatedHours: r.estimated_hours != null
      ? parseFloat(r.estimated_hours)
      : (r.payload?.estimatedHours != null ? parseFloat(r.payload.estimatedHours) : undefined),
    actualHours: r.actual_hours != null
      ? parseFloat(r.actual_hours)
      : (r.payload?.actualHours != null ? parseFloat(r.payload.actualHours) : undefined),
  };
}

export function registerTasksRoutes(app) {
  const router = express.Router();

  // -----------------------------------------------------------------------
  // GET /api/tasks — liste avec filtres: projectId, status, assignedTo, limit
  // -----------------------------------------------------------------------
  router.get("/", requireAuth, async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 500);
      const { projectId, status, assignedTo } = req.query;

      const conditions = [];
      const params = [];

      if (projectId) {
        params.push(parseInt(projectId, 10));
        conditions.push(`project_id = $${params.length}`);
      }

      if (status) {
        params.push(status);
        conditions.push(`status = $${params.length}`);
      }

      if (assignedTo) {
        if (assignedTo === "me") {
          // Résoudre 'me' vers l'ID de l'utilisateur connecté
          params.push(parseInt(req.auth?.userId, 10));
          conditions.push(`assigned_to = $${params.length}`);
        } else {
          params.push(parseInt(assignedTo, 10));
          conditions.push(`assigned_to = $${params.length}`);
        }
      }

      const whereClause = conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      params.push(limit);
      const query = `
        SELECT
          id,
          title,
          description,
          status,
          priority,
          due_date,
          project_id,
          assigned_to,
          category,
          agent_locked_by,
          payload,
          payload->>'estimatedHours' AS estimated_hours,
          payload->>'actualHours'    AS actual_hours,
          created_at,
          updated_at
        FROM tasks
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${params.length}
      `;

      const { rows } = await pool.query(query, params);
      const tasks = rows.map(mapTask);

      return res.json({
        tasks,
        total: tasks.length,
        page: 1,
        limit,
        totalPages: 1,
      });
    } catch (error) {
      console.error("[tasks] GET / Error:", error);
      return res.status(500).json({ message: "Erreur lors de la récupération des tâches" });
    }
  });

  // -----------------------------------------------------------------------
  // GET /api/tasks/:id — récupérer une tâche par ID
  // -----------------------------------------------------------------------
  router.get("/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `SELECT
           id, title, description, status, priority, due_date,
           project_id, assigned_to, category, agent_locked_by, payload,
           payload->>'estimatedHours' AS estimated_hours,
           payload->>'actualHours'    AS actual_hours,
           created_at, updated_at
         FROM tasks
         WHERE id = $1
         LIMIT 1`,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      return res.json(mapTask(rows[0]));
    } catch (error) {
      console.error("[tasks] GET /:id Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur lecture tâche" });
    }
  });

  // -----------------------------------------------------------------------
  // POST /api/tasks — créer une tâche
  // Body: title, description, priority, status, dueDate, projectId, assignedTo,
  //       category, estimatedHours
  // -----------------------------------------------------------------------
  router.post("/", requireAuth, async (req, res) => {
    try {
      const {
        title, description, priority, status,
        dueDate, projectId, assignedTo, category, estimatedHours,
      } = req.body || {};

      if (!title) return res.status(400).json({ message: "title requis" });

      // Payload de compatibilité ascendante (stocke aussi les champs dans JSONB)
      const payload = {
        description: description || "",
        priority: priority || "medium",
        dueDate: dueDate || null,
        category: category || "Général",
        estimatedHours: estimatedHours ?? null,
      };

      const { rows } = await pool.query(
        `INSERT INTO tasks
           (title, description, priority, status, due_date, project_id, assigned_to, category, payload, created_at, updated_at)
         VALUES
           ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, NOW(), NOW())
         RETURNING
           id, title, description, status, priority, due_date,
           project_id, assigned_to, category, agent_locked_by, payload,
           payload->>'estimatedHours' AS estimated_hours,
           created_at, updated_at`,
        [
          title,
          description || "",
          priority || "medium",
          status || "pending",
          dueDate || null,
          projectId ? parseInt(projectId, 10) : null,
          assignedTo ? parseInt(assignedTo, 10) : null,
          category || "Général",
          JSON.stringify(payload),
        ]
      );

      return res.status(201).json(mapTask(rows[0]));
    } catch (error) {
      console.error("[tasks] POST / Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur création tâche" });
    }
  });

  // -----------------------------------------------------------------------
  // PUT /api/tasks/:id — mettre à jour une tâche
  // -----------------------------------------------------------------------
  router.put("/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const {
        title, description, status, priority,
        dueDate, projectId, assignedTo, category,
        estimatedHours, actualHours,
      } = req.body || {};

      // Vérifier que la tâche existe
      const existing = await pool.query(`SELECT * FROM tasks WHERE id = $1 LIMIT 1`, [id]);
      if (!existing.rows.length) return res.status(404).json({ message: "Tâche introuvable" });

      const c = existing.rows[0];

      // Mettre à jour le payload JSONB (compatibilité ascendante)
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
        `UPDATE tasks
         SET
           title       = COALESCE($1, title),
           description = COALESCE($2, description),
           priority    = COALESCE($3, priority),
           status      = COALESCE($4, status),
           due_date    = CASE WHEN $5::text IS NOT NULL THEN $5::timestamptz ELSE due_date END,
           project_id  = CASE WHEN $6::text IS NOT NULL THEN $6::integer ELSE project_id END,
           assigned_to = CASE WHEN $7::text IS NOT NULL THEN $7::integer ELSE assigned_to END,
           category    = COALESCE($8, category),
           payload     = $9::jsonb,
           updated_at  = NOW()
         WHERE id = $10
         RETURNING
           id, title, description, status, priority, due_date,
           project_id, assigned_to, category, agent_locked_by, payload,
           payload->>'estimatedHours' AS estimated_hours,
           payload->>'actualHours'    AS actual_hours,
           created_at, updated_at`,
        [
          title || null,
          description !== undefined ? description : null,
          priority || null,
          status || null,
          dueDate !== undefined ? (dueDate || null) : null,
          projectId !== undefined ? (projectId ? String(projectId) : null) : null,
          assignedTo !== undefined ? (assignedTo ? String(assignedTo) : null) : null,
          category || null,
          JSON.stringify(mergedPayload),
          id,
        ]
      );

      return res.json(mapTask(rows[0]));
    } catch (error) {
      console.error("[tasks] PUT /:id Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur mise à jour tâche" });
    }
  });

  // -----------------------------------------------------------------------
  // DELETE /api/tasks/:id — supprimer une tâche
  // -----------------------------------------------------------------------
  router.delete("/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const result = await pool.query(`DELETE FROM tasks WHERE id = $1`, [id]);
      if (result.rowCount === 0) return res.status(404).json({ message: "Tâche introuvable" });
      return res.status(204).send();
    } catch (error) {
      console.error("[tasks] DELETE /:id Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur suppression tâche" });
    }
  });

  // -----------------------------------------------------------------------
  // PATCH /api/tasks/:id/status — changer le statut uniquement
  // -----------------------------------------------------------------------
  router.patch("/:id/status", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body || {};
      if (!status) return res.status(400).json({ message: "status requis" });

      const { rows } = await pool.query(
        `UPDATE tasks
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING
           id, title, description, status, priority, due_date,
           project_id, assigned_to, category, agent_locked_by, payload,
           created_at, updated_at`,
        [status, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      return res.json(mapTask(rows[0]));
    } catch (error) {
      console.error("[tasks] PATCH /:id/status Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur statut tâche" });
    }
  });

  // -----------------------------------------------------------------------
  // PATCH /api/tasks/:id/assign — assigner une tâche
  // -----------------------------------------------------------------------
  router.patch("/:id/assign", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { assignedTo } = req.body || {};

      const { rows } = await pool.query(
        `UPDATE tasks
         SET assigned_to = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING
           id, title, description, status, priority, due_date,
           project_id, assigned_to, category, agent_locked_by, payload,
           created_at, updated_at`,
        [assignedTo ? parseInt(assignedTo, 10) : null, id]
      );
      if (!rows.length) return res.status(404).json({ message: "Tâche introuvable" });
      return res.json(mapTask(rows[0]));
    } catch (error) {
      console.error("[tasks] PATCH /:id/assign Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur assignation tâche" });
    }
  });

  // -----------------------------------------------------------------------
  // POST /api/tasks/:id/comments — ajouter un commentaire
  // -----------------------------------------------------------------------
  router.post("/:id/comments", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { content } = req.body || {};
      if (!content) return res.status(400).json({ message: "content requis" });

      const { rows } = await pool.query(
        `INSERT INTO task_comments (task_id, user_id, user_name, content, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())
         RETURNING
           id::text AS id,
           user_id::text AS "userId",
           user_name AS "userName",
           content,
           created_at AS "createdAt",
           updated_at AS "updatedAt"`,
        [id, req.auth?.userId || null, req.auth?.email || req.auth?.userId || "User", content]
      );
      return res.status(201).json(rows[0]);
    } catch (error) {
      console.error("[tasks] POST /:id/comments Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur ajout commentaire" });
    }
  });

  // -----------------------------------------------------------------------
  // DELETE /api/tasks/:id/comments/:commentId
  // -----------------------------------------------------------------------
  router.delete("/:id/comments/:commentId", requireAuth, async (req, res) => {
    try {
      const { commentId } = req.params;
      await pool.query(`DELETE FROM task_comments WHERE id::text = $1`, [commentId]);
      return res.status(204).send();
    } catch (error) {
      console.error("[tasks] DELETE /:id/comments/:commentId Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur suppression commentaire" });
    }
  });

  // -----------------------------------------------------------------------
  // POST /api/tasks/:id/attachments — upload (non implémenté)
  // -----------------------------------------------------------------------
  router.post("/:id/attachments", requireAuth, async (req, res) => {
    return res.status(501).json({ message: "Upload fichier non implémenté côté backend" });
  });

  // -----------------------------------------------------------------------
  // DELETE /api/tasks/:id/attachments/:attachmentId
  // -----------------------------------------------------------------------
  router.delete("/:id/attachments/:attachmentId", requireAuth, async (req, res) => {
    try {
      const { attachmentId } = req.params;
      await pool.query(`DELETE FROM task_attachments WHERE id::text = $1`, [attachmentId]);
      return res.status(204).send();
    } catch (error) {
      console.error("[tasks] DELETE /:id/attachments/:attachmentId Error:", error);
      return res.status(500).json({ message: error?.message || "Erreur suppression pièce jointe" });
    }
  });

  app.use("/api/tasks", router);
}
