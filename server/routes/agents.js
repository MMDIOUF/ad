import express from "express";
import { pool } from "../lib/db/pool.js";

export function registerAgentRoutes(app) {
  const router = express.Router();

  router.post("/tasks", async (req, res) => {
    const { title, payload } = req.body || {};
    if (!title) {
      return res.status(400).json({ message: "title is required" });
    }

    try {
      const { rows } = await pool.query(
        `
          INSERT INTO tasks (title, payload)
          VALUES ($1, $2)
          RETURNING *
        `,
        [title, payload || {}]
      );
      res.status(201).json(rows[0]);
    } catch (error) {
      res.status(500).json({
        message: error?.message || "Failed to create task",
        stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
      });
    }
  });

  router.get("/tasks", async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `
          SELECT *
          FROM tasks
          ORDER BY created_at DESC
          LIMIT 100
        `
      );
      res.json(rows);
    } catch (error) {
      res.status(500).json({
        message: error?.message || "Failed to list tasks",
        stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
      });
    }
  });

  app.use("/api/agents", router);
}

