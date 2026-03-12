import fetch from "node-fetch";
import { acquirePendingTask, completeTask, updateAgentState, logAgentEvent, getRecentAgentEvents } from "../../services/agentService.js";

export function devopsAgentLoop({ pool, io, intervalMs = 30000, agentName = "DevOpsAutoFixer" }) {
  let running = false;
  let lastRestartAt = 0;

  const tick = async () => {
    if (running) return;
    running = true;

    try {
      await updateAgentState(agentName, {
        last_heartbeat: new Date(),
      });

      // Lire les derniers événements qui pourraient influencer la décision (cooldowns globaux, alertes...)
      await getRecentAgentEvents(agentName).catch(() => []);

      const task = await acquirePendingTask(agentName);
      if (!task) return;

      const { id, payload } = task;
      const kind = payload?.kind || "generic";

      if (kind === "ping_frontend") {
          const target = payload.target || "http://localhost:3000";
        try {
          const res = await fetch(target, { method: "GET" });
          if (!res.ok) {
            throw new Error(`Ping failed: HTTP ${res.status}`);
          }
          await completeTask(id, agentName, null);
          await logAgentEvent(agentName, {
            type: "info",
            taskId: id,
            payload: { kind, target, status: "ping_ok" },
          });
        } catch (error) {
          await completeTask(id, agentName, error);
        }
      } else if (kind === "restart_frontend_if_down") {
        const target = payload.target || "http://localhost:3000";
        const cooldownMs = payload.cooldownMs || 60_000;
        const now = Date.now();

        if (now - lastRestartAt < cooldownMs) {
          await completeTask(id, agentName, null);
        } else {
          try {
            const res = await fetch(target, { method: "GET" });
            if (!res.ok) {
              throw new Error(`Ping failed: HTTP ${res.status}`);
            }
            await completeTask(id, agentName, null);
          } catch (error) {
            lastRestartAt = now;
            await updateAgentState(agentName, {
              last_restart_at: new Date(),
              restart_status: "requested",
            });
            await completeTask(id, agentName, error);
            await logAgentEvent(agentName, {
              type: "warning",
              taskId: id,
              payload: { kind, target, error: String(error), action: "restart_requested" },
            });
            if (io) {
              io.emit("agent:event", {
                agent: agentName,
                type: "restart_requested",
                taskId: id,
              });
            }
          }
        }
      } else {
        await completeTask(id, agentName, null);
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("[agents] DevOps agent tick failed", error);
    } finally {
      running = false;
    }
  };

  setInterval(tick, intervalMs);
}

