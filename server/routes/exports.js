/**
 * exports.js — Export PDF / CSV pour les missions DGAP
 *
 * Routes :
 *   GET /api/exports/project/:id/pdf          — rapport HTML (print-ready) d'une mission
 *   GET /api/exports/projects/csv             — CSV de toutes les missions (filtres query)
 *   GET /api/exports/tasks/csv?projectId=X    — CSV des tâches d'un projet
 */

import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// ---------------------------------------------------------------------------
// Utilitaire CSV
// ---------------------------------------------------------------------------
function escapeCsvValue(val) {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(values) {
  return values.map(escapeCsvValue).join(",");
}

function buildCsvResponse(res, filename, headers, rows) {
  const BOM = "\uFEFF"; // BOM UTF-8 pour Excel
  const lines = [toCsvRow(headers), ...rows.map((r) => toCsvRow(r))];
  const csv = BOM + lines.join("\r\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(csv);
}

// ---------------------------------------------------------------------------
// Utilitaire HTML PDF
// ---------------------------------------------------------------------------
function formatDate(val) {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return String(val);
  }
}

function statusLabel(status, approved) {
  if (status === "archived") return "Archivée";
  if (status === "on_hold") return "En pause";
  if (!approved) return "En attente de validation";
  return "En exécution";
}

function badgeColor(status, approved) {
  if (status === "archived") return "#6b7280";
  if (status === "on_hold") return "#f59e0b";
  if (!approved) return "#3b82f6";
  return "#10b981";
}

function priorityLabel(p) {
  const map = { low: "Basse", medium: "Moyenne", high: "Haute", urgent: "Urgente" };
  return map[p] || p || "—";
}

function taskStatusLabel(s) {
  const map = {
    pending: "En attente",
    in_progress: "En cours",
    done: "Terminée",
    cancelled: "Annulée",
  };
  return map[s] || s || "—";
}

function buildPdfHtml(project, tasks) {
  const now = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const statusText = statusLabel(project.status, project.approved);
  const statusColor = badgeColor(project.status, project.approved);

  const taskRows = tasks.length
    ? tasks
        .map(
          (t) => `
        <tr>
          <td>${t.title || "—"}</td>
          <td>${taskStatusLabel(t.status)}</td>
          <td>${priorityLabel(t.priority)}</td>
          <td>${t.category || "—"}</td>
          <td>${formatDate(t.due_date)}</td>
          <td>${t.assignee_name || "—"}</td>
        </tr>`
        )
        .join("")
    : `<tr><td colspan="6" style="text-align:center;color:#9ca3af;font-style:italic">Aucune tâche</td></tr>`;

  const quotasTable =
    project.quotas_initial && typeof project.quotas_initial === "object"
      ? `<table class="tbl">
          <thead><tr>
            <th>Critère</th>
            <th>Quota initial</th>
            <th>Réalisé</th>
            <th>Taux</th>
          </tr></thead>
          <tbody>
            ${Object.entries(project.quotas_initial)
              .map(([key, valInit]) => {
                const valActual =
                  project.quotas_actuals && project.quotas_actuals[key] != null
                    ? Number(project.quotas_actuals[key])
                    : null;
                const init = Number(valInit) || 0;
                const actual = valActual ?? 0;
                const pct = init > 0 ? Math.round((actual / init) * 100) : null;
                return `<tr>
                  <td>${key}</td>
                  <td>${init}</td>
                  <td>${actual}</td>
                  <td>${pct != null ? `${pct}%` : "—"}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>`
      : `<p style="color:#9ca3af;font-style:italic">Aucun quota défini</p>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport Mission — ${project.name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      font-size: 12px;
      color: #1f2937;
      background: #fff;
      padding: 32px 40px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #1d4ed8;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .header-left h1 { font-size: 22px; font-weight: 700; color: #1d4ed8; }
    .header-left p { color: #6b7280; font-size: 11px; margin-top: 4px; }
    .header-right { text-align: right; color: #6b7280; font-size: 11px; }
    .badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 9999px;
      color: #fff;
      font-size: 10px;
      font-weight: 600;
      background: ${statusColor};
    }
    .section { margin-bottom: 24px; }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      color: #1d4ed8;
      border-left: 4px solid #1d4ed8;
      padding-left: 8px;
      margin-bottom: 12px;
    }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; }
    .field label { font-size: 10px; color: #6b7280; text-transform: uppercase; font-weight: 600; }
    .field span { display: block; font-size: 12px; color: #111827; margin-top: 1px; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 11px; }
    .tbl th {
      background: #f3f4f6;
      padding: 6px 8px;
      text-align: left;
      font-weight: 600;
      border: 1px solid #e5e7eb;
    }
    .tbl td {
      padding: 5px 8px;
      border: 1px solid #e5e7eb;
      vertical-align: top;
    }
    .tbl tr:nth-child(even) td { background: #f9fafb; }
    .footer {
      margin-top: 40px;
      border-top: 1px solid #e5e7eb;
      padding-top: 12px;
      text-align: center;
      font-size: 10px;
      color: #9ca3af;
    }
    @media print {
      body { padding: 16px 24px; }
      button.print-btn { display: none; }
      @page { margin: 15mm 10mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <h1>DGAP — Rapport de Mission</h1>
      <p>Direction Générale de l'Administration Pénitentiaire</p>
      <p style="margin-top:8px">
        <span style="font-weight:600;font-size:14px;color:#111827">${project.name}</span>
        &nbsp;&nbsp;<span class="badge">${statusText}</span>
      </p>
    </div>
    <div class="header-right">
      <p>Généré le ${now}</p>
      ${project.reference_code ? `<p style="margin-top:4px">Réf. <strong>${project.reference_code}</strong></p>` : ""}
      <button class="print-btn" onclick="window.print()" style="margin-top:8px;padding:5px 14px;background:#1d4ed8;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:11px">
        Imprimer / Enregistrer PDF
      </button>
    </div>
  </div>

  <!-- Informations générales -->
  <div class="section">
    <div class="section-title">Informations générales</div>
    <div class="grid">
      <div class="field"><label>Type de mission</label><span>${project.mission_type || "—"}</span></div>
      <div class="field"><label>Statut</label><span>${statusText}</span></div>
      <div class="field"><label>DRAP</label><span>${project.drap || "—"}</span></div>
      <div class="field"><label>Établissement</label><span>${project.establishment || "—"}</span></div>
      <div class="field"><label>Type d'établissement</label><span>${project.establishment_type || "—"}</span></div>
      <div class="field"><label>Capacité</label><span>${project.establishment_capacity || "—"}</span></div>
      <div class="field"><label>Priorité</label><span>${priorityLabel(project.priority)}</span></div>
      <div class="field"><label>Axe opérationnel</label><span>${project.operational_axis || "—"}</span></div>
      <div class="field"><label>Date début</label><span>${formatDate(project.start_date)}</span></div>
      <div class="field"><label>Date fin</label><span>${formatDate(project.end_date)}</span></div>
      <div class="field"><label>Date de soumission</label><span>${formatDate(project.submitted_at)}</span></div>
      <div class="field"><label>Date de validation</label><span>${formatDate(project.validated_at)}</span></div>
    </div>
    ${
      project.description
        ? `<div style="margin-top:12px" class="field"><label>Description</label><span>${project.description}</span></div>`
        : ""
    }
    ${
      project.legal_basis
        ? `<div style="margin-top:8px" class="field"><label>Base légale</label><span>${project.legal_basis}</span></div>`
        : ""
    }
    ${
      project.mission_scope
        ? `<div style="margin-top:8px" class="field"><label>Périmètre de la mission</label><span>${project.mission_scope}</span></div>`
        : ""
    }
    ${
      project.detention_context
        ? `<div style="margin-top:8px" class="field"><label>Contexte de détention</label><span>${project.detention_context}</span></div>`
        : ""
    }
  </div>

  <!-- Quotas -->
  <div class="section">
    <div class="section-title">Quotas</div>
    ${quotasTable}
  </div>

  <!-- Tâches -->
  <div class="section">
    <div class="section-title">Tâches (${tasks.length})</div>
    <table class="tbl">
      <thead>
        <tr>
          <th>Titre</th>
          <th>Statut</th>
          <th>Priorité</th>
          <th>Catégorie</th>
          <th>Échéance</th>
          <th>Assigné à</th>
        </tr>
      </thead>
      <tbody>
        ${taskRows}
      </tbody>
    </table>
  </div>

  <div class="footer">
    DGAP — Document généré automatiquement — Confidentiel
    ${project.reference_code ? ` — Réf. ${project.reference_code}` : ""}
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// GET /api/exports/project/:id/pdf
// ---------------------------------------------------------------------------
router.get("/project/:id/pdf", requireAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const { rows: pRows } = await pool.query(
      `SELECT p.*,
              TO_CHAR(p.start_date, 'YYYY-MM-DD') AS start_date,
              TO_CHAR(p.end_date,   'YYYY-MM-DD') AS end_date
       FROM projects p
       WHERE p.id = $1`,
      [parseInt(id, 10)]
    );

    if (!pRows.length) {
      return res.status(404).json({ message: "Mission non trouvée" });
    }

    const project = pRows[0];

    const { rows: tasks } = await pool.query(
      `SELECT t.*, u.full_name AS assignee_name
       FROM tasks t
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE t.project_id = $1
       ORDER BY t.created_at DESC`,
      [parseInt(id, 10)]
    );

    const html = buildPdfHtml(project, tasks);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  } catch (err) {
    console.error("[exports/project/pdf]", err);
    return res.status(500).json({ message: "Erreur lors de la génération du rapport", detail: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/exports/projects/csv
// Query params : status, drap, missionType, startDate, endDate
// ---------------------------------------------------------------------------
router.get("/projects/csv", requireAuth, async (req, res) => {
  const { status, drap, missionType, startDate, endDate } = req.query;

  try {
    const conditions = [];
    const values = [];

    if (status && status !== "all") {
      values.push(status);
      conditions.push(`p.status = $${values.length}`);
    }
    if (drap) {
      values.push(drap);
      conditions.push(`p.drap = $${values.length}`);
    }
    if (missionType) {
      values.push(missionType);
      conditions.push(`p.mission_type = $${values.length}`);
    }
    if (startDate) {
      values.push(startDate);
      conditions.push(`p.start_date >= $${values.length}`);
    }
    if (endDate) {
      values.push(endDate);
      conditions.push(`p.end_date <= $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await pool.query(
      `SELECT
         p.id,
         p.name,
         p.description,
         p.status,
         p.approved,
         p.mission_type,
         p.drap,
         p.establishment,
         p.establishment_type,
         p.establishment_capacity,
         p.priority,
         p.reference_code,
         p.operational_axis,
         p.legal_basis,
         TO_CHAR(p.start_date, 'DD/MM/YYYY') AS start_date,
         TO_CHAR(p.end_date,   'DD/MM/YYYY') AS end_date,
         TO_CHAR(p.submitted_at, 'DD/MM/YYYY') AS submitted_at,
         TO_CHAR(p.validated_at, 'DD/MM/YYYY') AS validated_at,
         TO_CHAR(p.created_at,   'DD/MM/YYYY') AS created_at
       FROM projects p
       ${where}
       ORDER BY p.created_at DESC`,
      values
    );

    const csvHeaders = [
      "ID",
      "Nom",
      "Description",
      "Statut",
      "Approuvé",
      "Type de mission",
      "DRAP",
      "Établissement",
      "Type établissement",
      "Capacité",
      "Priorité",
      "Code référence",
      "Axe opérationnel",
      "Base légale",
      "Date début",
      "Date fin",
      "Date soumission",
      "Date validation",
      "Date création",
    ];

    const csvRows = rows.map((r) => [
      r.id,
      r.name,
      r.description,
      statusLabel(r.status, r.approved),
      r.approved ? "Oui" : "Non",
      r.mission_type,
      r.drap,
      r.establishment,
      r.establishment_type,
      r.establishment_capacity,
      priorityLabel(r.priority),
      r.reference_code,
      r.operational_axis,
      r.legal_basis,
      r.start_date,
      r.end_date,
      r.submitted_at,
      r.validated_at,
      r.created_at,
    ]);

    const dateStr = new Date().toISOString().slice(0, 10);
    buildCsvResponse(res, `missions_dgap_${dateStr}.csv`, csvHeaders, csvRows);
  } catch (err) {
    console.error("[exports/projects/csv]", err);
    return res.status(500).json({ message: "Erreur lors de l'export CSV", detail: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /api/exports/tasks/csv?projectId=X
// ---------------------------------------------------------------------------
router.get("/tasks/csv", requireAuth, async (req, res) => {
  const { projectId } = req.query;

  try {
    const conditions = [];
    const values = [];

    if (projectId) {
      values.push(parseInt(projectId, 10));
      conditions.push(`t.project_id = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await pool.query(
      `SELECT
         t.id,
         t.title,
         t.description,
         t.status,
         t.priority,
         t.category,
         p.name AS project_name,
         u.full_name AS assignee_name,
         TO_CHAR(t.due_date,   'DD/MM/YYYY') AS due_date,
         TO_CHAR(t.created_at, 'DD/MM/YYYY') AS created_at,
         TO_CHAR(t.completed_at, 'DD/MM/YYYY') AS completed_at
       FROM tasks t
       LEFT JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assigned_to
       ${where}
       ORDER BY t.created_at DESC`,
      values
    );

    const csvHeaders = [
      "ID",
      "Titre",
      "Description",
      "Statut",
      "Priorité",
      "Catégorie",
      "Mission",
      "Assigné à",
      "Échéance",
      "Date création",
      "Date complétion",
    ];

    const csvRows = rows.map((r) => [
      r.id,
      r.title,
      r.description,
      taskStatusLabel(r.status),
      priorityLabel(r.priority),
      r.category,
      r.project_name,
      r.assignee_name,
      r.due_date,
      r.created_at,
      r.completed_at,
    ]);

    const suffix = projectId ? `_mission_${projectId}` : "_toutes_missions";
    const dateStr = new Date().toISOString().slice(0, 10);
    buildCsvResponse(res, `taches${suffix}_${dateStr}.csv`, csvHeaders, csvRows);
  } catch (err) {
    console.error("[exports/tasks/csv]", err);
    return res.status(500).json({ message: "Erreur lors de l'export CSV des tâches", detail: err.message });
  }
});

export function registerExportsRoutes(app) {
  app.use("/api/exports", router);
}

export default router;
