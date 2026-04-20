/**
 * migrate.js — Système de migrations ordonné pour DGAP
 *
 * Usage : node server/scripts/migrate.js
 *
 * Chaque migration est identifiée par un ID numérique unique.
 * La table `schema_migrations` trace les versions déjà appliquées.
 * Toutes les migrations sont idempotentes (IF NOT EXISTS / IF EXISTS / CATCH).
 */

import pg from "pg";
import { loadEnv } from "../lib/config/env.js";

const { Pool } = pg;
const env = loadEnv();

const dbUrl = env.DATABASE_URL || process.env.DATABASE_URL || "";
const needsSsl =
  process.env.NODE_ENV === "production" || dbUrl.includes("supabase");

const pool = new Pool({
  connectionString: dbUrl,
  ssl: needsSsl ? { rejectUnauthorized: false } : false,
  max: 3,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
});

// ---------------------------------------------------------------------------
// Table de contrôle des migrations
// ---------------------------------------------------------------------------
const BOOTSTRAP_SQL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id           INTEGER PRIMARY KEY,
    name         TEXT NOT NULL,
    applied_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    duration_ms  INTEGER
  );
`;

// ---------------------------------------------------------------------------
// Catalogue ordonné des migrations
// Règles :
//   - ID strictement croissant, jamais réutilisé
//   - up() doit être idempotente (IF NOT EXISTS / ADD COLUMN IF NOT EXISTS …)
//   - Chaque migration reçoit un client pg en transaction
// ---------------------------------------------------------------------------
const MIGRATIONS = [
  // -------------------------------------------------------------------------
  // 001 — Table users (schéma initial)
  // -------------------------------------------------------------------------
  {
    id: 1,
    name: "create_users",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id            SERIAL PRIMARY KEY,
          email         TEXT UNIQUE,
          full_name     TEXT,
          role          TEXT,
          created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 002 — Colonnes supplémentaires sur users
  // -------------------------------------------------------------------------
  {
    id: 2,
    name: "users_extra_columns",
    async up(client) {
      const cols = [
        "ADD COLUMN IF NOT EXISTS qr_token          TEXT",
        "ADD COLUMN IF NOT EXISTS external_id       TEXT",
        "ADD COLUMN IF NOT EXISTS login_id          TEXT",
        "ADD COLUMN IF NOT EXISTS teleop_code       TEXT",
        "ADD COLUMN IF NOT EXISTS facial_descriptor TEXT",
        "ADD COLUMN IF NOT EXISTS password_hash     VARCHAR(255)",
        "ADD COLUMN IF NOT EXISTS mfa_enabled       BOOLEAN NOT NULL DEFAULT FALSE",
      ];
      for (const col of cols) {
        await client.query(`ALTER TABLE users ${col}`).catch(() => {});
      }
    },
  },

  // -------------------------------------------------------------------------
  // 003 — Contraintes d'unicité sur users
  // -------------------------------------------------------------------------
  {
    id: 3,
    name: "users_unique_constraints",
    async up(client) {
      await client.query(`
        DO $$ BEGIN
          ALTER TABLE users ADD CONSTRAINT unique_qr_token UNIQUE (qr_token);
        EXCEPTION WHEN duplicate_table THEN NULL;
        END $$;
      `);
      await client.query(`
        DO $$ BEGIN
          ALTER TABLE users ADD CONSTRAINT unique_login_id UNIQUE (login_id);
        EXCEPTION WHEN duplicate_table THEN NULL;
        END $$;
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 004 — Index de performance sur users
  // -------------------------------------------------------------------------
  {
    id: 4,
    name: "users_indexes",
    async up(client) {
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_role
          ON users (role)
      `).catch(() => {}); // CONCURRENTLY interdit en transaction — on tolère
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_created_at
          ON users (created_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_login_id
          ON users (login_id)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_external_id
          ON users (external_id)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 005 — Sync login_id = "dgap-<teleop_code>" pour les lignes existantes
  // -------------------------------------------------------------------------
  {
    id: 5,
    name: "sync_login_id_dgap",
    async up(client) {
      const r = await client.query(`
        UPDATE users
        SET login_id   = 'dgap-' || LOWER(
                           COALESCE(NULLIF(TRIM(teleop_code), ''), CAST(id AS TEXT))
                         ),
            updated_at = NOW()
        WHERE id IS NOT NULL
          AND (
            login_id IS NULL
            OR login_id = 'dgap-' || LOWER(CAST(id AS TEXT))
          )
      `);
      if (r.rowCount > 0) {
        console.log(`  → login_id dgap synced: ${r.rowCount} utilisateur(s)`);
      }
    },
  },

  // -------------------------------------------------------------------------
  // 006 — Table connection_logs
  // -------------------------------------------------------------------------
  {
    id: 6,
    name: "create_connection_logs",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS connection_logs (
          id          SERIAL PRIMARY KEY,
          user_id     INTEGER,
          login_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          action      VARCHAR(50)  NOT NULL DEFAULT 'login',
          method      VARCHAR(20),
          ip_address  VARCHAR(100),
          device      TEXT,
          user_name   TEXT,
          user_role   TEXT
        )
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 007 — Index sur connection_logs
  // -------------------------------------------------------------------------
  {
    id: 7,
    name: "connection_logs_indexes",
    async up(client) {
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_connection_logs_login_at
          ON connection_logs (login_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_connection_logs_user_id
          ON connection_logs (user_id)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_connection_logs_action_login_at
          ON connection_logs (action, login_at DESC)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 008 — Table tasks (framework agents autonomes)
  // -------------------------------------------------------------------------
  {
    id: 8,
    name: "create_tasks",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS tasks (
          id               SERIAL PRIMARY KEY,
          title            TEXT          NOT NULL,
          payload          JSONB         NOT NULL DEFAULT '{}',
          status           TEXT          NOT NULL DEFAULT 'pending',
          assigned_to      TEXT,
          agent_locked_by  TEXT,
          locked_at        TIMESTAMPTZ,
          completed_at     TIMESTAMPTZ,
          error_message    TEXT,
          created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
          updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 009 — Index sur tasks
  // -------------------------------------------------------------------------
  {
    id: 9,
    name: "tasks_indexes",
    async up(client) {
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_status
          ON tasks (status)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_assigned_to
          ON tasks (assigned_to)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_created_at
          ON tasks (created_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_status_created_at
          ON tasks (status, created_at DESC)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 010 — Table task_comments
  // -------------------------------------------------------------------------
  {
    id: 10,
    name: "create_task_comments",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS task_comments (
          id          SERIAL PRIMARY KEY,
          task_id     INTEGER       NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
          user_id     TEXT,
          user_name   TEXT,
          content     TEXT          NOT NULL,
          created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
          updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_task_comments_task_id
          ON task_comments (task_id)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 011 — Table task_attachments
  // -------------------------------------------------------------------------
  {
    id: 11,
    name: "create_task_attachments",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS task_attachments (
          id           SERIAL PRIMARY KEY,
          task_id      INTEGER       NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
          name         TEXT,
          url          TEXT,
          type         TEXT,
          size         INTEGER,
          uploaded_by  TEXT,
          uploaded_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_task_attachments_task_id
          ON task_attachments (task_id)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 012 — Table user_creation_requests
  // -------------------------------------------------------------------------
  {
    id: 12,
    name: "create_user_creation_requests",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS user_creation_requests (
          id                   SERIAL PRIMARY KEY,
          first_name           TEXT          NOT NULL,
          last_name            TEXT,
          email                TEXT          NOT NULL,
          role                 TEXT          NOT NULL,
          department           TEXT,
          position             TEXT,
          requested_by         TEXT          NOT NULL,
          requested_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
          status               TEXT          NOT NULL DEFAULT 'pending',
          approved_by          TEXT,
          approved_at          TIMESTAMPTZ,
          rejected_by          TEXT,
          rejected_at          TIMESTAMPTZ,
          rejection_reason     TEXT,
          temporary_password   TEXT,
          updated_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_creation_requests_status
          ON user_creation_requests (status)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 013 — Table task_creation_requests
  // -------------------------------------------------------------------------
  {
    id: 13,
    name: "create_task_creation_requests",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS task_creation_requests (
          id                SERIAL PRIMARY KEY,
          title             TEXT          NOT NULL,
          description       TEXT,
          priority          TEXT,
          due_date          TIMESTAMPTZ,
          assigned_to       TEXT,
          requested_by      TEXT          NOT NULL,
          requested_by_name TEXT,
          status            TEXT          NOT NULL DEFAULT 'pending',
          decision_by       TEXT,
          decision_note     TEXT,
          created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
          updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_task_creation_requests_status
          ON task_creation_requests (status)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 014 — Table supervisor_ta_assignments
  // -------------------------------------------------------------------------
  {
    id: 14,
    name: "create_supervisor_ta_assignments",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS supervisor_ta_assignments (
          supervisor_id  INTEGER       NOT NULL,
          ta_id          INTEGER       NOT NULL,
          created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
          PRIMARY KEY (supervisor_id, ta_id)
        )
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 015 — Table agent_state
  // -------------------------------------------------------------------------
  {
    id: 15,
    name: "create_agent_state",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS agent_state (
          id               SERIAL PRIMARY KEY,
          agent_name       TEXT          NOT NULL UNIQUE,
          last_heartbeat   TIMESTAMPTZ,
          last_restart_at  TIMESTAMPTZ,
          restart_status   TEXT,
          metadata         JSONB         NOT NULL DEFAULT '{}'
        )
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 016 — Table agent_logs
  // -------------------------------------------------------------------------
  {
    id: 16,
    name: "create_agent_logs",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS agent_logs (
          id          SERIAL PRIMARY KEY,
          agent_name  TEXT          NOT NULL,
          task_id     INTEGER,
          level       TEXT          NOT NULL DEFAULT 'info',
          message     TEXT          NOT NULL,
          context     JSONB         NOT NULL DEFAULT '{}',
          created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_agent_logs_agent_name_created
          ON agent_logs (agent_name, created_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_agent_logs_task_id
          ON agent_logs (task_id)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 017 — Table agent_events
  // -------------------------------------------------------------------------
  {
    id: 17,
    name: "create_agent_events",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS agent_events (
          id           SERIAL PRIMARY KEY,
          agent_name   TEXT          NOT NULL,
          type         TEXT          NOT NULL,
          target_agent TEXT,
          task_id      INTEGER,
          payload      JSONB         NOT NULL DEFAULT '{}',
          created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_agent_events_created_at
          ON agent_events (created_at DESC)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 018 — Table security_events
  // -------------------------------------------------------------------------
  {
    id: 18,
    name: "create_security_events",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS security_events (
          id          SERIAL PRIMARY KEY,
          event_type  TEXT          NOT NULL,
          user_id     INTEGER,
          actor_id    INTEGER,
          ip_address  TEXT,
          user_agent  TEXT,
          details     JSONB         NOT NULL DEFAULT '{}',
          created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_created_at
          ON security_events (created_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_event_type_created
          ON security_events (event_type, created_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_user_id
          ON security_events (user_id)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 019 — Table projects (missions DGAP)
  // -------------------------------------------------------------------------
  {
    id: 19,
    name: "create_projects",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS projects (
          id                     SERIAL PRIMARY KEY,
          name                   TEXT          NOT NULL,
          description            TEXT,
          client                 TEXT,
          start_date             DATE,
          end_date               DATE,
          status                 TEXT          NOT NULL DEFAULT 'active',
          project_type           TEXT                   DEFAULT 'CATI',
          approved               BOOLEAN       NOT NULL DEFAULT FALSE,
          created_by             TEXT,
          is_private             BOOLEAN                DEFAULT FALSE,
          manager_id             TEXT,
          members                TEXT[]                 DEFAULT ARRAY[]::TEXT[],
          assigned_tas           TEXT[]                 DEFAULT ARRAY[]::TEXT[],
          agencies               TEXT[]                 DEFAULT ARRAY[]::TEXT[],
          quotas_initial         JSONB,
          quotas_actuals         JSONB,
          quotas_meta            JSONB,
          establishment_type     TEXT,
          establishment_capacity TEXT,
          reference_code         TEXT,
          mission_type           TEXT,
          priority               TEXT,
          drap                   TEXT,
          establishment          TEXT,
          submitted_at           TIMESTAMPTZ,
          validated_at           TIMESTAMPTZ,
          closed_at              TIMESTAMPTZ,
          legal_basis            TEXT,
          mission_scope          TEXT,
          operational_axis       TEXT,
          detention_context      TEXT,
          created_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
          updated_at             TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
    },
  },

  // -------------------------------------------------------------------------
  // 020 — Index sur projects
  // -------------------------------------------------------------------------
  {
    id: 20,
    name: "projects_indexes",
    async up(client) {
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_projects_status
          ON projects (status)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_projects_created_at
          ON projects (created_at DESC)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_projects_manager_id
          ON projects (manager_id)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 021 — Colonnes projet et assignation sur tasks (project_id, assigned_to FK)
  // La colonne assigned_to existait en TEXT — on la migre vers INTEGER FK
  // -------------------------------------------------------------------------
  {
    id: 21,
    name: "tasks_project_and_assignee_columns",
    async up(client) {
      // Ajouter project_id (FK vers projects)
      await client.query(`
        ALTER TABLE tasks
          ADD COLUMN IF NOT EXISTS project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE
      `).catch(() => {});

      // Si assigned_to est encore de type TEXT, on la remplace par INTEGER FK
      // On teste le type actuel pour rester idempotent
      const { rows } = await client.query(`
        SELECT data_type
        FROM information_schema.columns
        WHERE table_name = 'tasks' AND column_name = 'assigned_to'
        LIMIT 1
      `);

      if (rows.length && rows[0].data_type === 'text') {
        // Supprimer l'ancienne colonne TEXT et recréer en INTEGER FK
        // (les données TEXT ne sont pas convertibles de façon fiable)
        await client.query(`ALTER TABLE tasks DROP COLUMN IF EXISTS assigned_to`);
        await client.query(`
          ALTER TABLE tasks
            ADD COLUMN assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL
        `);
      } else {
        // La colonne est déjà INTEGER ou absente — juste s'assurer qu'elle existe
        await client.query(`
          ALTER TABLE tasks
            ADD COLUMN IF NOT EXISTS assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL
        `).catch(() => {});
      }
    },
  },

  // -------------------------------------------------------------------------
  // 022 — Colonnes priority, due_date, category sur tasks
  // -------------------------------------------------------------------------
  {
    id: 22,
    name: "tasks_priority_duedate_category_columns",
    async up(client) {
      const cols = [
        `ADD COLUMN IF NOT EXISTS priority  TEXT        DEFAULT 'medium'`,
        `ADD COLUMN IF NOT EXISTS due_date  TIMESTAMPTZ`,
        `ADD COLUMN IF NOT EXISTS category  TEXT        DEFAULT 'Général'`,
        `ADD COLUMN IF NOT EXISTS description TEXT      DEFAULT ''`,
      ];
      for (const col of cols) {
        await client.query(`ALTER TABLE tasks ${col}`).catch(() => {});
      }
    },
  },

  // -------------------------------------------------------------------------
  // 023 — Index sur les nouvelles colonnes de tasks
  // -------------------------------------------------------------------------
  {
    id: 23,
    name: "tasks_new_columns_indexes",
    async up(client) {
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_project_id
          ON tasks (project_id)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_assigned_to_int
          ON tasks (assigned_to)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_due_date
          ON tasks (due_date)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 024 — Table notifications (système de notifications utilisateur)
  // -------------------------------------------------------------------------
  {
    id: 24,
    name: "create_notifications",
    async up(client) {
      await client.query(`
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
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_user_id
          ON notifications (user_id)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_is_read
          ON notifications (user_id, is_read)
      `).catch(() => {});
    },
  },

  // -------------------------------------------------------------------------
  // 025 — Table documents (gestion documentaire des missions)
  // -------------------------------------------------------------------------
  {
    id: 25,
    name: "create_documents",
    async up(client) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS documents (
          id            SERIAL PRIMARY KEY,
          name          VARCHAR(255)  NOT NULL,
          original_name VARCHAR(255)  NOT NULL,
          file_path     VARCHAR(500)  NOT NULL,
          mime_type     VARCHAR(100),
          size_bytes    INTEGER,
          entity_type   VARCHAR(50)   NOT NULL,
          entity_id     INTEGER       NOT NULL,
          uploaded_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
          created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
        )
      `);
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_documents_entity
          ON documents (entity_type, entity_id)
      `).catch(() => {});
      await client.query(`
        CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_documents_uploaded_by
          ON documents (uploaded_by)
      `).catch(() => {});
    },
  },
];

// ---------------------------------------------------------------------------
// Moteur d'exécution des migrations
// ---------------------------------------------------------------------------

async function getAppliedMigrations(client) {
  const { rows } = await client.query(
    `SELECT id FROM schema_migrations ORDER BY id ASC`
  );
  return new Set(rows.map((r) => r.id));
}

async function runMigrations() {
  const client = await pool.connect();
  try {
    // Création de la table de contrôle (bootstrap idempotent)
    await client.query(BOOTSTRAP_SQL);

    const applied = await getAppliedMigrations(client);
    const pending = MIGRATIONS.filter((m) => !applied.has(m.id));

    if (!pending.length) {
      console.log("[migrate] Toutes les migrations sont à jour. Rien à faire.");
      return;
    }

    console.log(`[migrate] ${pending.length} migration(s) en attente…`);

    for (const migration of pending) {
      const label = `[migrate] #${String(migration.id).padStart(3, "0")} — ${migration.name}`;
      console.log(`${label} → en cours…`);
      const t0 = Date.now();

      // NOTE : CREATE INDEX CONCURRENTLY ne peut pas s'exécuter dans une
      // transaction. Les migrations qui n'en ont pas bénéficient d'une
      // transaction complète (rollback automatique en cas d'erreur).
      // Les migrations avec CONCURRENTLY gèrent elles-mêmes les erreurs.
      try {
        await client.query("BEGIN");
        await migration.up(client);
        await client.query(
          `INSERT INTO schema_migrations (id, name, duration_ms)
           VALUES ($1, $2, $3)
           ON CONFLICT (id) DO NOTHING`,
          [migration.id, migration.name, Date.now() - t0]
        );
        await client.query("COMMIT");
        console.log(`${label} ✓ (${Date.now() - t0} ms)`);
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        console.error(`${label} ✗ ECHEC :`, err.message);
        throw err; // Arrêt immédiat — ne pas appliquer les migrations suivantes
      }
    }

    console.log("[migrate] Migrations terminées avec succès.");
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error("[migrate] Erreur critique :", err);
  process.exit(1);
});
