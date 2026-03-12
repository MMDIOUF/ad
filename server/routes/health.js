import express from "express";
import { healthCheck } from "../lib/db/pool.js";

export function registerHealthRoutes(app) {
  const router = express.Router();

  router.get("/health", async (_req, res) => {
    try {
      const dbOk = await healthCheck().catch(() => false);
      res.json({
        status: "ok",
        db: dbOk ? "up" : "down",
      });
    } catch (error) {
      res.status(500).json({
        status: "error",
        message: error?.message || "Health check failed",
      });
    }
  });

  app.use("/api", router);
}

