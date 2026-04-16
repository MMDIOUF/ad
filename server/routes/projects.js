import express from "express";
import { pool } from "../lib/db/pool.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const ACCESS_ROLES = [
  // DGAP référentiel interne
  "DGAP-DIR",
  "DGAP-DC-AJ",
  "DGAP-DC-RH",
  "DGAP-DC-SEC",
  "DGAP-DC-RS",
  "DGAP-DC-FIN",
  "DGAP-INS",
  "DGAP-CON",
  "DGAP-AA",
  "DGAP-SUR",
  "DGAP-SEC",
  "DGAP-CHA",
  "DRAP-DIR",
  "DRAP-OFF",
  "DRAP-COM",
  "DRAP-SEC",
  "ETS-DIR",
  "ETS-ADJ",
  "ETS-GFC",
  "ETS-GRE",
  "ETS-CC",
  "ETS-COM",
  "ETS-INF",
];

const DGAP_ADMIN_ROLES = ["DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN"];
const DGAP_PROJECT_LEAD_ROLES = [
  "DGAP-DIR",
  "DGAP-DC-AJ",
  "DGAP-DC-RH",
  "DGAP-DC-SEC",
  "DGAP-DC-RS",
  "DGAP-DC-FIN",
  "DRAP-DIR",
  "ETS-DIR",
  "ETS-ADJ",
];
const DGAP_CONTROL_ROLES = ["DGAP-INS", "DGAP-CON", "DGAP-SUR", "DRAP-OFF", "ETS-CC"];
const DGAP_SUPERVISION_ROLES = ["DGAP-SUR", "DRAP-DIR", "DRAP-OFF", "ETS-DIR", "ETS-ADJ"];
const DGAP_ASSIGNABLE_ROLES = new Set([...DGAP_PROJECT_LEAD_ROLES, ...DGAP_CONTROL_ROLES, ...DGAP_SUPERVISION_ROLES]);

async function fetchUserRolesByIds(ids = []) {
  const cleaned = Array.from(new Set((ids || []).map((v) => String(v || "").trim()).filter(Boolean)));
  if (!cleaned.length) return new Map();
  const { rows } = await pool.query(
    `
      SELECT CAST(id AS TEXT) AS id, role
      FROM users
      WHERE CAST(id AS TEXT) = ANY($1::text[])
    `,
    [cleaned]
  );
  const byId = new Map();
  for (const r of rows) byId.set(String(r.id), String(r.role || ""));
  return byId;
}

async function validateDgapProjectPayload(b, actorRole, { partial = false } = {}) {
  const errors = [];
  const has = (k) => Object.prototype.hasOwnProperty.call(b || {}, k);

  const drap = String(b?.drap || "").trim();
  const legalBasis = String(b?.legalBasis || "").trim();
  const missionScope = String(b?.missionScope || "").trim();
  const establishment = String(b?.establishment || "").trim();
  const establishmentType = String(b?.establishmentType || "").trim();
  const establishmentCapacity = String(b?.establishmentCapacity || "").trim();
  const missionType = String(b?.missionType || "").trim();
  const operationalAxis = String(b?.operationalAxis || "").trim();
  const projectType = String(b?.projectType || "").trim();

  if (!partial || has("drap")) if (!drap) errors.push("DRAP requise");
  if (!partial || has("legalBasis")) if (!legalBasis) errors.push("Base juridique requise");
  if (!partial || has("missionScope")) if (!missionScope) errors.push("Périmètre opérationnel requis");
  if (!partial || has("establishment")) if (!establishment) errors.push("Établissement requis");
  if (!partial || has("establishmentType")) if (!establishmentType) errors.push("Typologie d'établissement requise");
  if (!partial || has("establishmentCapacity")) if (!establishmentCapacity) errors.push("Capacité d'établissement requise");
  if (!partial || has("missionType")) if (!missionType) errors.push("Type de mission requis");
  if (!partial || has("operationalAxis")) if (!operationalAxis) errors.push("Axe opérationnel requis");

  const isDgapAdmin = DGAP_ADMIN_ROLES.includes(String(actorRole || ""));
  if ((!partial || has("projectType")) && !isDgapAdmin && projectType && projectType !== "CATI") {
    errors.push("Modalité non autorisée (CATI uniquement hors administration centrale DGAP)");
  }

  const managerId = String(b?.managerId || "").trim();
  const members = Array.isArray(b?.members) ? b.members.map((v) => String(v || "").trim()).filter(Boolean) : [];
  if (!partial || has("managerId") || has("members")) {
    if (!managerId && !members.length) errors.push("Pilotage requis (pilote principal ou membres)");
  }

  const candidateIds = [...members, ...(managerId ? [managerId] : [])];
  if (candidateIds.length) {
    const byId = await fetchUserRolesByIds(candidateIds);
    const unknownIds = candidateIds.filter((id) => !byId.has(id));
    if (unknownIds.length) errors.push(`Utilisateurs introuvables: ${unknownIds.join(", ")}`);

    if (managerId) {
      const managerRole = byId.get(managerId);
      if (managerRole && !DGAP_PROJECT_LEAD_ROLES.includes(managerRole)) {
        errors.push("Le pilote principal doit appartenir aux rôles de pilotage DGAP/DRAP/ETS");
      }
    }

    const invalidMembers = members.filter((id) => {
      const role = byId.get(id);
      return role && !DGAP_ASSIGNABLE_ROLES.has(role);
    });
    if (invalidMembers.length) errors.push(`Membres invalides (hors périmètre DGAP assignable): ${invalidMembers.join(", ")}`);
  }

  return { valid: errors.length === 0, errors };
}

function mapProjectRow(r) {
  return {
    id: String(r.id),
    name: r.name,
    description: r.description || "",
    client: r.client || "",
    startDate: r.startDate ? String(r.startDate) : "",
    endDate: r.endDate ? String(r.endDate) : undefined,
    status: r.status || "active",
    projectType: r.projectType || "CATI",
    approved: !!r.approved,
    createdBy: r.createdBy ? String(r.createdBy) : undefined,
    isPrivate: !!r.isPrivate,
    managerId: r.managerId ? String(r.managerId) : undefined,
    members: Array.isArray(r.members) ? r.members.map(String) : [],
    assignedTAs: Array.isArray(r.assignedTAs) ? r.assignedTAs.map(String) : [],
    agencies: Array.isArray(r.agencies) ? r.agencies : [],
    quotasInitial: r.quotasInitial || undefined,
    quotasActuals: r.quotasActuals || undefined,
    quotasMeta: r.quotasMeta || undefined,

    // DGAP mission fields
    referenceCode: r.referenceCode || undefined,
    missionType: r.missionType || undefined,
    priority: r.priority || undefined,
    drap: r.drap || undefined,
    establishment: r.establishment || undefined,
    establishmentType: r.establishmentType || undefined,
    establishmentCapacity: r.establishmentCapacity || undefined,
    submittedAt: r.submittedAt ? new Date(r.submittedAt).toISOString() : undefined,
    validatedAt: r.validatedAt ? new Date(r.validatedAt).toISOString() : undefined,
    closedAt: r.closedAt ? new Date(r.closedAt).toISOString() : undefined,
    legalBasis: r.legalBasis || undefined,
    missionScope: r.missionScope || undefined,
    operationalAxis: r.operationalAxis || undefined,
    detentionContext: r.detentionContext || undefined,

    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
  };
}

async function logMissionEvent(req, eventType, details = {}, projectId = null) {
  try {
    const actorId = req.auth?.userId ? Number(req.auth.userId) : null;
    const ip = req.headers["x-forwarded-for"]?.toString()?.split(",")[0]?.trim() || req.socket?.remoteAddress || null;
    const ua = req.headers["user-agent"] || null;
    await pool.query(
      `
        INSERT INTO security_events (event_type, user_id, actor_id, ip_address, user_agent, details)
        VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [eventType, null, actorId, ip, ua, { ...(details || {}), projectId }]
    );
  } catch {}
}

export const registerProjectsRoutes = (app) => {
  const router = express.Router();

  router.get("/", requireAuth, requireRoles(ACCESS_ROLES), async (_req, res) => {
    try {
      const { rows } = await pool.query(
        `
          SELECT
            id,
            name,
            description,
            client,
            start_date AS "startDate",
            end_date AS "endDate",
            status,
            project_type AS "projectType",
            approved,
            created_by AS "createdBy",
            is_private AS "isPrivate",
            manager_id AS "managerId",
            members AS "members",
            assigned_tas AS "assignedTAs",
            agencies AS "agencies",
            quotas_initial AS "quotasInitial",
            quotas_actuals AS "quotasActuals",
            quotas_meta AS "quotasMeta",
            reference_code AS "referenceCode",
            mission_type AS "missionType",
            priority,
            drap,
            establishment,
            establishment_type AS "establishmentType",
            establishment_capacity AS "establishmentCapacity",
            submitted_at AS "submittedAt",
            validated_at AS "validatedAt",
            closed_at AS "closedAt",
            legal_basis AS "legalBasis",
            mission_scope AS "missionScope",
            operational_axis AS "operationalAxis",
            detention_context AS "detentionContext",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
          FROM projects
          ORDER BY updated_at DESC NULLS LAST, id DESC
          LIMIT 2000
        `
      );
      return res.json(rows.map(mapProjectRow));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "projects list error" });
    }
  });

  router.get("/:id", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          SELECT
            id,
            name,
            description,
            client,
            start_date AS "startDate",
            end_date AS "endDate",
            status,
            project_type AS "projectType",
            approved,
            created_by AS "createdBy",
            is_private AS "isPrivate",
            manager_id AS "managerId",
            members AS "members",
            assigned_tas AS "assignedTAs",
            agencies AS "agencies",
            quotas_initial AS "quotasInitial",
            quotas_actuals AS "quotasActuals",
            quotas_meta AS "quotasMeta",
            reference_code AS "referenceCode",
            mission_type AS "missionType",
            priority,
            drap,
            establishment,
            establishment_type AS "establishmentType",
            establishment_capacity AS "establishmentCapacity",
            submitted_at AS "submittedAt",
            validated_at AS "validatedAt",
            closed_at AS "closedAt",
            legal_basis AS "legalBasis",
            mission_scope AS "missionScope",
            operational_axis AS "operationalAxis",
            detention_context AS "detentionContext",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
          FROM projects
          WHERE CAST(id AS TEXT) = $1
          LIMIT 1
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      return res.json(mapProjectRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "project get error" });
    }
  });

  router.post("/", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const b = req.body || {};
      if (!b.name) return res.status(400).json({ message: "name requis" });
      const actorRole = String(req.auth?.role || "");
      const validation = await validateDgapProjectPayload(b, actorRole, { partial: false });
      if (!validation.valid) return res.status(400).json({ message: validation.errors.join(" | ") });

      const normalizedProjectType = DGAP_ADMIN_ROLES.includes(actorRole) ? (b.projectType || "CATI") : "CATI";

      const { rows } = await pool.query(
        `
          INSERT INTO projects (
            name, description, client,
            start_date, end_date,
            status, project_type, approved,
            created_by, is_private, manager_id,
            members, agencies,
            quotas_initial, quotas_meta,
            reference_code, mission_type, priority, drap, establishment, establishment_type, establishment_capacity,
            submitted_at, validated_at, closed_at,
            legal_basis, mission_scope, operational_axis, detention_context,
            created_at, updated_at
          )
          VALUES (
            $1,$2,$3,
            $4,$5,
            $6,$7,$8,
            $9,$10,$11,
            $12,$13,
            $14,$15,
            $16,$17,$18,$19,$20,$21,$22,
            $23,$24,$25,
            $26,$27,$28,$29,
            NOW(), NOW()
          )
          RETURNING
            id,
            name,
            description,
            client,
            start_date AS "startDate",
            end_date AS "endDate",
            status,
            project_type AS "projectType",
            approved,
            created_by AS "createdBy",
            is_private AS "isPrivate",
            manager_id AS "managerId",
            members AS "members",
            assigned_tas AS "assignedTAs",
            agencies AS "agencies",
            quotas_initial AS "quotasInitial",
            quotas_actuals AS "quotasActuals",
            quotas_meta AS "quotasMeta",
            reference_code AS "referenceCode",
            mission_type AS "missionType",
            priority,
            drap,
            establishment,
            establishment_type AS "establishmentType",
            establishment_capacity AS "establishmentCapacity",
            submitted_at AS "submittedAt",
            validated_at AS "validatedAt",
            closed_at AS "closedAt",
            legal_basis AS "legalBasis",
            mission_scope AS "missionScope",
            operational_axis AS "operationalAxis",
            detention_context AS "detentionContext",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
        `,
        [
          b.name,
          b.description || null,
          b.client || null,
          b.startDate || null,
          b.endDate || null,
          b.status || "active",
          normalizedProjectType,
          !!b.approved,
          req.auth?.userId ? String(req.auth.userId) : (b.createdBy || null),
          !!b.isPrivate,
          b.managerId || null,
          Array.isArray(b.members) ? b.members : [],
          Array.isArray(b.agencies) ? b.agencies : [],
          b.quotasInitial || null,
          b.quotasMeta || null,
          b.referenceCode || null,
          b.missionType || null,
          b.priority || null,
          b.drap || null,
          b.establishment || null,
          b.establishmentType || null,
          b.establishmentCapacity || null,
          b.submittedAt ? new Date(b.submittedAt) : null,
          b.validatedAt ? new Date(b.validatedAt) : null,
          b.closedAt ? new Date(b.closedAt) : null,
          b.legalBasis || null,
          b.missionScope || null,
          b.operationalAxis || null,
          b.detentionContext || null,
        ]
      );

      await logMissionEvent(req, "mission.create", { name: b.name }, rows[0]?.id);
      return res.status(201).json(mapProjectRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "project create error" });
    }
  });

  router.put("/:id", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const b = req.body || {};
      const actorRole = String(req.auth?.role || "");
      const validation = await validateDgapProjectPayload(b, actorRole, { partial: true });
      if (!validation.valid) return res.status(400).json({ message: validation.errors.join(" | ") });

      const normalizedProjectType = Object.prototype.hasOwnProperty.call(b, "projectType")
        ? (DGAP_ADMIN_ROLES.includes(actorRole) ? b.projectType : "CATI")
        : null;

      const { rows } = await pool.query(
        `
          UPDATE projects
          SET
            name = COALESCE($1, name),
            description = COALESCE($2, description),
            client = COALESCE($3, client),
            start_date = COALESCE($4, start_date),
            end_date = COALESCE($5, end_date),
            status = COALESCE($6, status),
            project_type = COALESCE($7, project_type),
            approved = COALESCE($8, approved),
            is_private = COALESCE($9, is_private),
            manager_id = COALESCE($10, manager_id),
            members = COALESCE($11, members),
            agencies = COALESCE($12, agencies),
            quotas_initial = COALESCE($13, quotas_initial),
            quotas_meta = COALESCE($14, quotas_meta),
            reference_code = COALESCE($15, reference_code),
            mission_type = COALESCE($16, mission_type),
            priority = COALESCE($17, priority),
            drap = COALESCE($18, drap),
            establishment = COALESCE($19, establishment),
            establishment_type = COALESCE($20, establishment_type),
            establishment_capacity = COALESCE($21, establishment_capacity),
            submitted_at = COALESCE($22, submitted_at),
            validated_at = COALESCE($23, validated_at),
            closed_at = COALESCE($24, closed_at),
            legal_basis = COALESCE($25, legal_basis),
            mission_scope = COALESCE($26, mission_scope),
            operational_axis = COALESCE($27, operational_axis),
            detention_context = COALESCE($28, detention_context),
            updated_at = NOW()
          WHERE CAST(id AS TEXT) = $29
          RETURNING
            id,
            name,
            description,
            client,
            start_date AS "startDate",
            end_date AS "endDate",
            status,
            project_type AS "projectType",
            approved,
            created_by AS "createdBy",
            is_private AS "isPrivate",
            manager_id AS "managerId",
            members AS "members",
            assigned_tas AS "assignedTAs",
            agencies AS "agencies",
            quotas_initial AS "quotasInitial",
            quotas_actuals AS "quotasActuals",
            quotas_meta AS "quotasMeta",
            reference_code AS "referenceCode",
            mission_type AS "missionType",
            priority,
            drap,
            establishment,
            establishment_type AS "establishmentType",
            establishment_capacity AS "establishmentCapacity",
            submitted_at AS "submittedAt",
            validated_at AS "validatedAt",
            closed_at AS "closedAt",
            legal_basis AS "legalBasis",
            mission_scope AS "missionScope",
            operational_axis AS "operationalAxis",
            detention_context AS "detentionContext",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
        `,
        [
          b.name ?? null,
          b.description ?? null,
          b.client ?? null,
          b.startDate ?? null,
          b.endDate ?? null,
          b.status ?? null,
          normalizedProjectType,
          typeof b.approved === "boolean" ? b.approved : null,
          typeof b.isPrivate === "boolean" ? b.isPrivate : null,
          b.managerId ?? null,
          Array.isArray(b.members) ? b.members : null,
          Array.isArray(b.agencies) ? b.agencies : null,
          b.quotasInitial ?? null,
          b.quotasMeta ?? null,
          b.referenceCode ?? null,
          b.missionType ?? null,
          b.priority ?? null,
          b.drap ?? null,
          b.establishment ?? null,
          b.establishmentType ?? null,
          b.establishmentCapacity ?? null,
          b.submittedAt ? new Date(b.submittedAt) : null,
          b.validatedAt ? new Date(b.validatedAt) : null,
          b.closedAt ? new Date(b.closedAt) : null,
          b.legalBasis ?? null,
          b.missionScope ?? null,
          b.operationalAxis ?? null,
          b.detentionContext ?? null,
          id,
        ]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.update", {}, rows[0]?.id);
      return res.json(mapProjectRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "project update error" });
    }
  });

  // Workflow: submit / validate / hold / archive / close
  router.post("/:id/submit", requireAuth, requireRoles(ACCESS_ROLES), async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          UPDATE projects
          SET submitted_at = COALESCE(submitted_at, NOW()),
              updated_at = NOW()
          WHERE CAST(id AS TEXT) = $1
          RETURNING id, submitted_at AS "submittedAt"
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.submit", {}, id);
      return res.json({ success: true, submittedAt: rows[0].submittedAt ? new Date(rows[0].submittedAt).toISOString() : null });
    } catch (e) {
      return res.status(500).json({ message: e?.message || "submit error" });
    }
  });

  router.post(
    "/:id/approve",
    requireAuth,
    requireRoles(["DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN", "DGAP-INS", "DRAP-DIR"]),
    async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          UPDATE projects
          SET approved = TRUE,
              validated_at = COALESCE(validated_at, NOW()),
              updated_at = NOW()
          WHERE CAST(id AS TEXT) = $1
          RETURNING
            id,
            name,
            description,
            client,
            start_date AS "startDate",
            end_date AS "endDate",
            status,
            project_type AS "projectType",
            approved,
            created_by AS "createdBy",
            is_private AS "isPrivate",
            manager_id AS "managerId",
            members AS "members",
            assigned_tas AS "assignedTAs",
            agencies AS "agencies",
            quotas_initial AS "quotasInitial",
            quotas_actuals AS "quotasActuals",
            quotas_meta AS "quotasMeta",
            reference_code AS "referenceCode",
            mission_type AS "missionType",
            priority,
            drap,
            establishment,
            establishment_type AS "establishmentType",
            establishment_capacity AS "establishmentCapacity",
            submitted_at AS "submittedAt",
            validated_at AS "validatedAt",
            closed_at AS "closedAt",
            legal_basis AS "legalBasis",
            mission_scope AS "missionScope",
            operational_axis AS "operationalAxis",
            detention_context AS "detentionContext",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.approve", {}, id);
      return res.json(mapProjectRow(rows[0]));
    } catch (e) {
      return res.status(500).json({ message: e?.message || "approve error" });
    }
    }
  );

  router.post(
    "/:id/hold",
    requireAuth,
    requireRoles(["DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN", "DRAP-DIR", "ETS-DIR", "ETS-ADJ"]),
    async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          UPDATE projects
          SET status = 'on_hold', updated_at = NOW()
          WHERE CAST(id AS TEXT) = $1
          RETURNING id, status
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.hold", {}, id);
      return res.json({ success: true, status: rows[0].status });
    } catch (e) {
      return res.status(500).json({ message: e?.message || "hold error" });
    }
    }
  );

  router.post(
    "/:id/archive",
    requireAuth,
    requireRoles(["DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN", "DGAP-INS", "DRAP-DIR"]),
    async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          UPDATE projects
          SET status = 'archived', updated_at = NOW()
          WHERE CAST(id AS TEXT) = $1
          RETURNING id, status
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.archive", {}, id);
      return res.json({ success: true, status: rows[0].status });
    } catch (e) {
      return res.status(500).json({ message: e?.message || "archive error" });
    }
    }
  );

  router.post(
    "/:id/close",
    requireAuth,
    requireRoles(["DGAP-DIR", "DGAP-DC-AJ", "DGAP-DC-RH", "DGAP-DC-SEC", "DGAP-DC-RS", "DGAP-DC-FIN", "DRAP-DIR", "ETS-DIR", "ETS-ADJ"]),
    async (req, res) => {
    try {
      const { id } = req.params;
      const { rows } = await pool.query(
        `
          UPDATE projects
          SET closed_at = COALESCE(closed_at, NOW()),
              updated_at = NOW()
          WHERE CAST(id AS TEXT) = $1
          RETURNING id, closed_at AS "closedAt"
        `,
        [id]
      );
      if (!rows.length) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.close", {}, id);
      return res.json({ success: true, closedAt: rows[0].closedAt ? new Date(rows[0].closedAt).toISOString() : null });
    } catch (e) {
      return res.status(500).json({ message: e?.message || "close error" });
    }
    }
  );

  router.delete("/:id", requireAuth, requireRoles(["DGAP-DIR"]), async (req, res) => {
    try {
      const { id } = req.params;
      const result = await pool.query(`DELETE FROM projects WHERE CAST(id AS TEXT) = $1`, [id]);
      if (result.rowCount === 0) return res.status(404).json({ message: "Mission introuvable" });
      await logMissionEvent(req, "mission.delete", {}, id);
      return res.status(204).send();
    } catch (e) {
      return res.status(500).json({ message: e?.message || "project delete error" });
    }
  });

  app.use("/api/projects", router);
};
