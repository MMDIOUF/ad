import { devopsAgentLoop } from "./roles/devopsAgent.js";
import { backendAgentLoop } from "./roles/backendAgent.js";
import { qaAgentLoop } from "./roles/qaAgent.js";

const DEFAULT_INTERVAL_MS = 30_000;

export function startAgentsOrchestrator(deps) {
  const intervalMs = DEFAULT_INTERVAL_MS;

  // Département DevOps : supervision des serveurs, ports, redémarrages
  devopsAgentLoop({
    ...deps,
    intervalMs,
    agentName: "DevOpsAutoFixer",
  });

  // Département Backend : migrations, normalisation, synchro données biométriques/QR
  backendAgentLoop({
    ...deps,
    intervalMs,
    agentName: "BackendMaintainer",
  });

  // Département QA : vérifications, tests fumée, audits de cohérence
  qaAgentLoop({
    ...deps,
    intervalMs: intervalMs * 1.5,
    agentName: "QAAuditor",
  });
}

