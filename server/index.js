import express from "express";
import http from "http";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import { Server as SocketIOServer } from "socket.io";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { pool } from "./lib/db/pool.js";
import { loadEnv } from "./lib/config/env.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerAgentRoutes } from "./routes/agents.js";
import { registerAuthBioRoutes } from "./routes/authBio.js";
import { registerAuthQrRoutes } from "./routes/authQr.js";
import { registerAuthPasswordRoutes } from "./routes/authPassword.js";
import { registerProjectsRoutes } from "./routes/projects.js";
import { registerJournalRoutes } from "./routes/journal.js";
import { registerTasksRoutes } from "./routes/tasks.js";
import { startAgentsOrchestrator } from "./agents/index.js";

const env = loadEnv();

const app = express();
const server = http.createServer(app);

const PgSession = pgSession(session);

// Synchronisation automatique de la base de données au démarrage
(async () => {
  try {
    console.log('[db] Synchronisation du schéma...');
    
    // Table users - Création et Colonnes
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE,
        full_name TEXT,
        role TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `).catch(() => {});
    
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS qr_token TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS external_id TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS teleop_code TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS facial_descriptor TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD CONSTRAINT unique_qr_token UNIQUE (qr_token)').catch(() => {});
    
    // Table connection_logs - Création et Colonnes
    await pool.query(`
      CREATE TABLE IF NOT EXISTS connection_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        login_at TIMESTAMPTZ DEFAULT NOW()
      )
    `).catch(() => {});
    
    await pool.query('ALTER TABLE connection_logs ADD COLUMN IF NOT EXISTS action VARCHAR(50) DEFAULT \'login\'').catch(() => {});
    await pool.query('ALTER TABLE connection_logs ADD COLUMN IF NOT EXISTS method VARCHAR(20)').catch(() => {});
    await pool.query('ALTER TABLE connection_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(100)').catch(() => {});
    await pool.query('ALTER TABLE connection_logs ADD COLUMN IF NOT EXISTS device TEXT').catch(() => {});
    await pool.query('ALTER TABLE connection_logs ADD COLUMN IF NOT EXISTS user_name TEXT').catch(() => {});
    await pool.query('ALTER TABLE connection_logs ADD COLUMN IF NOT EXISTS user_role TEXT').catch(() => {});
    
    // Table tasks et agents framework
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        payload JSONB DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'pending',
        assigned_to TEXT,
        agent_locked_by TEXT,
        locked_at TIMESTAMPTZ,
        completed_at TIMESTAMPTZ,
        error_message TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});
    
    await pool.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to TEXT').catch(() => {});
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS agent_state (
        id SERIAL PRIMARY KEY,
        agent_name TEXT NOT NULL UNIQUE,
        last_heartbeat TIMESTAMPTZ,
        last_restart_at TIMESTAMPTZ,
        restart_status TEXT,
        metadata JSONB DEFAULT '{}'
      )
    `).catch(() => {});

    await pool.query(`
      CREATE TABLE IF NOT EXISTS agent_logs (
        id SERIAL PRIMARY KEY,
        agent_name TEXT NOT NULL,
        task_id INTEGER,
        level TEXT NOT NULL DEFAULT 'info',
        message TEXT NOT NULL,
        context JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    await pool.query(`
      CREATE TABLE IF NOT EXISTS agent_events (
        id SERIAL PRIMARY KEY,
        agent_name TEXT NOT NULL,
        type TEXT NOT NULL,
        target_agent TEXT,
        task_id INTEGER,
        payload JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    console.log('[db] Schéma synchronisé avec succès.');
  } catch (error) {
    console.error('[db] Erreur lors de la synchronisation du schéma:', error);
  }
})();

// Basic middlewares
app.use(compression());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: (origin, callback) => {
      // Autoriser les requêtes sans origin (Postman, curl, mobile)
      if (!origin) return callback(null, true);
      
      const allowed = (process.env.CORS_ORIGIN || '')
        .split(',')
        .map(o => o.trim())
        .filter(Boolean);

      // Toujours autoriser les URLs Vercel du projet
      const isVercel = origin.includes('adminta') && origin.includes('vercel.app');
      const isAllowed = allowed.includes(origin) || isVercel;

      if (isAllowed) {
        callback(null, true);
      } else {
        console.warn(`[CORS] Blocked origin: ${origin}`);
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization', 
      'X-Requested-With',
      'x-user-active',
      'x-session-id',
      'x-client-version',
      'x-user-id',
      'x-user-role',
      'x-allowed-project-type',
      'X-User-Id',
      'X-User-Role',
      'X-Allowed-Project-Type',
      'X-User-Active',
    ],
  })
);
app.use(morgan("dev"));

// Sessions backed by PostgreSQL (optional but ready)
app.use(
  session({
    store: new PgSession({
      pool,
      tableName: "session",
      createTableIfMissing: true,
    }),
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      sameSite: "lax",
      httpOnly: true,
      secure: env.NODE_ENV === "production",
    },
  })
);

// Routes
registerHealthRoutes(app);
registerAgentRoutes(app);
registerAuthBioRoutes(app);
registerAuthQrRoutes(app);
registerAuthPasswordRoutes(app);
registerProjectsRoutes(app);
registerJournalRoutes(app);
registerTasksRoutes(app);

// Socket.io for real-time events (notifications, agents telemetry, etc.)
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.on("connection", (socket) => {
  // Placeholder: we can later authenticate the socket with JWT or session
  // and join per-user or per-role rooms.
  socket.on("disconnect", () => {
    // No-op for now
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[server] Global Error:', err);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err : {},
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined
  });
});

// Start HTTP server and agents orchestrator
server.listen(env.PORT || 10000, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(`[server] Listening on port ${env.PORT || 10000} (env=${env.NODE_ENV})`);
  startAgentsOrchestrator({ pool, io });
});

