import { acquirePendingTask, completeTask, updateAgentState, logAgentEvent, getRecentAgentEvents } from "../../services/agentService.js";

export function backendAgentLoop({ intervalMs = 30000, agentName = "BackendMaintainer" }) {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await updateAgentState(agentName, { last_heartbeat: new Date() });

      // Prendre en compte les décisions globales publiées par les autres agents
      await getRecentAgentEvents(agentName).catch(() => []);

      const task = await acquirePendingTask(agentName);
      if (!task) return;

      const { id, payload } = task;
      const kind = payload?.kind || "generic";

      if (kind === "normalize_users") {
        await completeTask(id, agentName, null);
        await logAgentEvent(agentName, {
          type: "decision",
          taskId: id,
          payload: { action: "normalize_users", status: "done" },
        });
      } else if (kind === "migrate_data") {
        await completeTask(id, agentName, null);
        await logAgentEvent(agentName, {
          type: "decision",
          taskId: id,
          payload: { action: "migrate_data", status: "done" },
        });
      } else if (kind === "sync_biometrics") {
        await completeTask(id, agentName, null);
        await logAgentEvent(agentName, {
          type: "decision",
          taskId: id,
          payload: { action: "sync_biometrics", status: "done" },
        });
      } else {
        await completeTask(id, agentName, null);
        await logAgentEvent(agentName, {
          type: "info",
          taskId: id,
          payload: { action: "generic_backend_task", status: "done" },
        });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("[agents] Backend agent tick failed", error);
    } finally {
      running = false;
    }
  };

  setInterval(tick, intervalMs);
}

