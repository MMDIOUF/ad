import express from "express";
import http from "http";
import cors from "cors";
import compression from "compression";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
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
import { registerStatsRoutes } from "./routes/stats.js";
import { registerUsersListRoutes } from "./routes/usersList.js";
import { registerUserRequestsRoutes } from "./routes/userRequests.js";
import { registerTaskRequestsRoutes } from "./routes/taskRequests.js";
import { registerSupervisorTaRoutes } from "./routes/supervisorTa.js";
import { registerNotificationsRoutes } from "./routes/notifications.js";
import { registerDocumentsRoutes } from "./routes/documents.js";
import { registerExportsRoutes } from "./routes/exports.js";
import { startAgentsOrchestrator } from "./agents/index.js";

const env = loadEnv();

const app = express();
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
const server = http.createServer(app);

const PgSession = pgSession(session);

function isCorsOriginAllowed(origin) {
  if (!origin) return true;
  const configured = String(env.CORS_ORIGIN || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const devDefaults = env.NODE_ENV !== "production"
    ? ["http://localhost:3000", "https://localhost:3000", "http://127.0.0.1:3000", "https://127.0.0.1:3000"]
    : [];
  const allowed = new Set([...configured, ...devDefaults]);
  return allowed.has(origin);
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
  message: { message: "Trop de tentatives, réessayez plus tard." },
});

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
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS login_id TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS teleop_code TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS facial_descriptor TEXT').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)').catch(() => {});
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT FALSE').catch(() => {});
    await pool.query('ALTER TABLE users ADD CONSTRAINT unique_qr_token UNIQUE (qr_token)').catch(() => {});
    await pool.query('ALTER TABLE users ADD CONSTRAINT unique_login_id UNIQUE (login_id)').catch(() => {});

    // Synchroniser login_id = "dgap-<teleop_code>" pour tous les utilisateurs
    await pool.query(`
      UPDATE users
      SET login_id   = 'dgap-' || LOWER(
                         COALESCE(NULLIF(TRIM(teleop_code), ''), CAST(id AS TEXT))
                       ),
          updated_at = NOW()
      WHERE id IS NOT NULL
        AND (
          login_id IS NULL
          OR login_id = 'dgap-' || LOWER(CAST(id AS TEXT))
        );
    `).then(r => {
      if (r.rowCount > 0) console.log(`[db] login_id dgap synced: ${r.rowCount} user(s)`);
    }).catch(() => {});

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
      CREATE TABLE IF NOT EXISTS task_comments (
        id SERIAL PRIMARY KEY,
        task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        user_id TEXT,
        user_name TEXT,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});
    await pool.query(`
      CREATE TABLE IF NOT EXISTS task_attachments (
        id SERIAL PRIMARY KEY,
        task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        name TEXT,
        url TEXT,
        type TEXT,
        size INTEGER,
        uploaded_by TEXT,
        uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_creation_requests (
        id SERIAL PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT,
        email TEXT NOT NULL,
        role TEXT NOT NULL,
        department TEXT,
        position TEXT,
        requested_by TEXT NOT NULL,
        requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        status TEXT NOT NULL DEFAULT 'pending',
        approved_by TEXT,
        approved_at TIMESTAMPTZ,
        rejected_by TEXT,
        rejected_at TIMESTAMPTZ,
        rejection_reason TEXT,
        temporary_password TEXT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    await pool.query(`
      CREATE TABLE IF NOT EXISTS task_creation_requests (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        priority TEXT,
        due_date TIMESTAMPTZ,
        assigned_to TEXT,
        requested_by TEXT NOT NULL,
        requested_by_name TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        decision_by TEXT,
        decision_note TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    await pool.query(`
      CREATE TABLE IF NOT EXISTS supervisor_ta_assignments (
        supervisor_id INTEGER NOT NULL,
        ta_id INTEGER NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (supervisor_id, ta_id)
      )
    `).catch(() => {});
    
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

    await pool.query(`
      CREATE TABLE IF NOT EXISTS security_events (
        id SERIAL PRIMARY KEY,
        event_type TEXT NOT NULL,
        user_id INTEGER,
        actor_id INTEGER,
        ip_address TEXT,
        user_agent TEXT,
        details JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    // Table projects (missions DGAP)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        client TEXT,
        start_date DATE,
        end_date DATE,
        status TEXT NOT NULL DEFAULT 'active',
        project_type TEXT DEFAULT 'CATI',
        approved BOOLEAN NOT NULL DEFAULT FALSE,
        created_by TEXT,
        is_private BOOLEAN DEFAULT FALSE,
        manager_id TEXT,
        members TEXT[] DEFAULT ARRAY[]::TEXT[],
        assigned_tas TEXT[] DEFAULT ARRAY[]::TEXT[],
        agencies TEXT[] DEFAULT ARRAY[]::TEXT[],
        quotas_initial JSONB,
        quotas_actuals JSONB,
        quotas_meta JSONB,
        establishment_type TEXT,
        establishment_capacity TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});

    // Mission-centric fields (added progressively)
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS reference_code TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS mission_type TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS priority TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS drap TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS establishment TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS establishment_type TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS establishment_capacity TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS validated_at TIMESTAMPTZ').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS legal_basis TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS mission_scope TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS operational_axis TEXT').catch(() => {});
    await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS detention_context TEXT').catch(() => {});

    // Table notifications
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id         SERIAL PRIMARY KEY,
        user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
        type       VARCHAR(50)  NOT NULL,
        title      VARCHAR(200) NOT NULL,
        message    TEXT         NOT NULL,
        link       VARCHAR(500),
        is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      )
    `).catch(() => {});
    await pool.query('CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id)').catch(() => {});
    await pool.query('CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications (user_id, is_read)').catch(() => {});

    console.log('[db] Schéma synchronisé avec succès.');
  } catch (error) {
    console.error('[db] Erreur lors de la synchronisation du schéma:', error);
  }
})();

// Basic middlewares
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (isCorsOriginAllowed(origin)) return callback(null, true);
      console.warn(`[CORS] Blocked origin: ${origin}`);
      callback(new Error(`CORS: origin ${origin} not allowed`));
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

app.use("/api/auth", authLimiter);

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
registerStatsRoutes(app);
registerUsersListRoutes(app);
registerUserRequestsRoutes(app);
registerTaskRequestsRoutes(app);
registerSupervisorTaRoutes(app);
registerNotificationsRoutes(app);
registerDocumentsRoutes(app);
registerExportsRoutes(app);

// Socket.io for real-time events (notifications, agents telemetry, etc.)
const io = new SocketIOServer(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (isCorsOriginAllowed(origin)) return callback(null, true);
      return callback(new Error(`Socket.IO CORS: ${origin} not allowed`));
    },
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
  const status = err.status || 500;
  const dev = env.NODE_ENV === "development";
  res.status(status).json({
    message: err.message || "Internal Server Error",
    ...(dev && { stack: err.stack }),
  });
});

// Start HTTP server and agents orchestrator
server.listen(env.PORT || 10000, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(`[server] Listening on port ${env.PORT || 10000} (env=${env.NODE_ENV})`);
  startAgentsOrchestrator({ pool, io });
});

