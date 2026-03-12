-- Base schema for autonomous agents tasks framework

CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  payload JSONB,
  status TEXT NOT NULL DEFAULT 'pending',
  agent_locked_by TEXT,
  locked_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_status
  ON tasks(status);

CREATE TABLE IF NOT EXISTS agent_state (
  id SERIAL PRIMARY KEY,
  agent_name TEXT NOT NULL UNIQUE,
  last_heartbeat TIMESTAMPTZ,
  last_restart_at TIMESTAMPTZ,
  restart_status TEXT,
  metadata JSONB
);

CREATE TABLE IF NOT EXISTS agent_logs (
  id SERIAL PRIMARY KEY,
  agent_name TEXT NOT NULL,
  task_id INTEGER,
  level TEXT NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  context JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Espace de collaboration entre agents (événements structurés)
CREATE TABLE IF NOT EXISTS agent_events (
  id SERIAL PRIMARY KEY,
  agent_name TEXT NOT NULL,
  type TEXT NOT NULL, -- decision, warning, info, handoff, plan...
  target_agent TEXT,  -- NULL = broadcast
  task_id INTEGER,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_events_created_at
  ON agent_events(created_at DESC);


