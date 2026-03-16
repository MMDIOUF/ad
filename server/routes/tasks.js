import express from "express";
import { pool } from "../lib/db/pool.js";

export function registerTasksRoutes(app) {
  const router = express.Router();

  // Liste des tâches (utilisée par TADashboard)
  router.get("/", async (req, res) => {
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

  app.use("/api/tasks", router);
}
