/**
 * Référentiel DGAP (Sénégal) — listes pour missions / établissements.
 * Sources: administrationpenitentiaire.sn (organigramme, DRAP, services centraux), décret 2023-679.
 */

export type DrapCode =
  | "DRAP_DKR"
  | "DRAP_THIES_DIOURBEL"
  | "DRAP_SL_LOUGA"
  | "DRAP_KFK"
  | "DRAP_TAMBACOUNDA"
  | "DRAP_ZIG_KOLDA";

export interface DrapOption {
  code: DrapCode;
  label: string;
  regions: string;
}

/** Les 6 DRAP officielles */
export const DRAP_LIST: DrapOption[] = [
  { code: "DRAP_DKR", label: "DRAP Dakar", regions: "Région de Dakar" },
  { code: "DRAP_THIES_DIOURBEL", label: "DRAP Thiès–Diourbel", regions: "Thiès, Diourbel" },
  { code: "DRAP_SL_LOUGA", label: "DRAP Saint-Louis–Louga", regions: "Saint-Louis, Louga" },
  { code: "DRAP_KFK", label: "DRAP Kaolack–Fatick–Kaffrine", regions: "Kaolack, Fatick, Kaffrine" },
  { code: "DRAP_TAMBACOUNDA", label: "DRAP Tambacounda", regions: "Tambacounda" },
  { code: "DRAP_ZIG_KOLDA", label: "DRAP Ziguinchor–Kolda", regions: "Ziguinchor, Kolda, Sédhiou" },
];

/** Typologie d’établissement (37 établissements au total — répartition par type) */
export const ESTABLISHMENT_TYPE_OPTIONS = [
  { value: "MA", label: "Maison d'arrêt (MA)" },
  { value: "MAC", label: "Maison d'arrêt et de correction (MAC)" },
  { value: "MC", label: "Maison de correction (MC)" },
  { value: "CAMP_PENAL", label: "Camp pénal" },
] as const;

export type EstablishmentTypeCode = (typeof ESTABLISHMENT_TYPE_OPTIONS)[number]["value"];

/** Capacité — impacte l’organigramme type (<100 vs ≥100 détenus) */
export const ESTABLISHMENT_CAPACITY_OPTIONS = [
  { value: "lt100", label: "Moins de 100 détenus" },
  { value: "gte100", label: "100 détenus et plus" },
] as const;

/** Exemples d’établissements par DRAP (illustratif, saisie libre possible) */
export const ESTABLISHMENT_EXAMPLES_BY_DRAP: Record<DrapCode, string[]> = {
  DRAP_DKR: [
    "M.A.R. Dakar",
    "Camp Pénal Liberté 6",
    "MAC Cap Manuel",
    "MAC Hann (mineurs)",
    "MAC Femmes Liberté 6",
    "MAC Femmes Rufisque",
    "MC Sébikotane",
    "MAC Pavillon spécial",
  ],
  DRAP_THIES_DIOURBEL: ["MAC Thiès", "MAC Mbour", "MAC Tivaouane", "MAC Diourbel", "MAC Mbacké", "MAC Bambey"],
  DRAP_SL_LOUGA: ["MAC Saint-Louis", "MAC Dagana", "MAC Podor", "MAC Louga", "MAC Kébémer", "MAC Linguère"],
  DRAP_KFK: [
    "MAC Kaolack",
    "MAC Kaffrine",
    "MAC Nioro",
    "Camp pénal Koutal",
    "MAC Fatick",
    "MAC Gossas",
    "MAC Foundiougne",
  ],
  DRAP_TAMBACOUNDA: ["MAC Tambacounda", "MAC Bakel", "MAC Kédougou"],
  DRAP_ZIG_KOLDA: ["MAC Ziguinchor", "MAC Bignona", "MAC Oussouye", "MAC Kolda", "MAC Sédhiou", "MAC Vélingara"],
};

/** Types de mission alignés sur les missions DGAP (services centraux + terrain) */
export const DGAP_MISSION_TYPES = [
  { value: "inspection_controle", label: "Inspection / contrôle interne" },
  { value: "securite_penitentiaire", label: "Sécurité pénitentiaire & sûreté" },
  { value: "affaires_juridiques_planif", label: "Affaires juridiques, planification & statistiques" },
  { value: "finances_budget_materiel", label: "Finances, budget, matériel & infrastructures" },
  { value: "ressources_humaines", label: "Ressources humaines & formation" },
  { value: "reinsertion_sociale", label: "Réinsertion sociale & ateliers" },
  { value: "action_medicale_sociale", label: "Action médicale et sociale" },
  { value: "transfert_logistique", label: "Transfèrement / logistique" },
  { value: "coordination_drap", label: "Coordination DRAP / établissements" },
  { value: "autre", label: "Autre (préciser dans la description)" },
] as const;

/** Axes opérationnels alignés sur les directions centrales DGAP */
export const DGAP_OPERATIONAL_AXES = [
  { value: "dc_aj_planif_stats_ets", label: "Affaires juridiques, planification, statistiques & établissements" },
  { value: "dc_finances_budget_materiel", label: "Finances, budget, matériel & infrastructures" },
  { value: "dc_rh", label: "Ressources humaines" },
  { value: "dc_securite_penitentiaire", label: "Sécurité pénitentiaire" },
  { value: "dc_reinsertion", label: "Réinsertion sociale" },
  { value: "dc_medical_social", label: "Action médicale et sociale" },
  { value: "inspection_interne", label: "Inspection interne des services pénitentiaires" },
  { value: "execution_decisions", label: "Exécution des décisions judiciaires & détention" },
  { value: "coordination_drap_etablissements", label: "Coordination DRAP ↔ établissements" },
] as const;

/** Codes rôles applicatifs DGAP (pour menus / permissions) */
export const DGAP_ROLE_CODES: string[] = [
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

/** Tous les rôles reconnus pour l’UI (navigation, badges) */
export const ALL_APP_ROLES: string[] = [...DGAP_ROLE_CODES];

/** Aligné sur `ADMINS` (permissions) — écrans d’administration */
export const ADMIN_UI_ROLES: string[] = [
  "DGAP-DIR",
  "DGAP-DC-AJ",
  "DGAP-DC-RH",
  "DGAP-DC-SEC",
  "DGAP-DC-RS",
  "DGAP-DC-FIN",
];

/** Rapports — pilotage / encadrement */
export const REPORTS_NAV_ROLES: string[] = [
  "DGAP-DIR",
  "DGAP-INS",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
];

/** Demandes superviseur — aligné sur supervision étendue */
export const SUPERVISION_REQUESTS_NAV_ROLES: string[] = [
  "DGAP-INS",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
  "DGAP-SUR",
];

/** Aide — même périmètre que l’historique Rapports */
export const HELP_NAV_ROLES: string[] = [...REPORTS_NAV_ROLES];

/** Mon profil — personnel opérationnel (hors admins centraux) */
export const PROFILE_NAV_ROLES: string[] = ALL_APP_ROLES.filter(
  (r) =>
    ![
      "DGAP-DIR",
      "DGAP-DC-AJ",
      "DGAP-DC-RH",
      "DGAP-DC-SEC",
      "DGAP-DC-RS",
      "DGAP-DC-FIN",
      "DRAP-DIR",
    ].includes(r)
);

/** Création de mission — profils pilotes */
export const DGAP_PROJECT_LEAD_ROLES: string[] = [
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

/** Création de mission — contrôle / inspection */
export const DGAP_CONTROL_ROLES: string[] = [
  "DGAP-INS",
  "DGAP-CON",
  "DGAP-SUR",
  "DRAP-OFF",
  "ETS-CC",
];

/** Création de mission — supervision opérationnelle */
export const DGAP_SUPERVISION_ROLES: string[] = [
  "DGAP-SUR",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
];

/** Migration wizard : anciens codes → nouveaux référentiels */
export const LEGACY_MISSION_TYPE_MAP: Record<string, (typeof DGAP_MISSION_TYPES)[number]["value"]> = {
  surveillance: "securite_penitentiaire",
  reinsertion: "reinsertion_sociale",
  inspection: "inspection_controle",
  transferement: "transfert_logistique",
  support_sante: "action_medicale_sociale",
  logistique: "transfert_logistique",
};

export const LEGACY_OPERATIONAL_AXIS_MAP: Record<string, (typeof DGAP_OPERATIONAL_AXES)[number]["value"]> = {
  execution_peines: "execution_decisions",
  detention_provisoire: "execution_decisions",
  reinsertion_sociale: "dc_reinsertion",
  controle_services: "inspection_interne",
};

const MISSION_VALUES = new Set(DGAP_MISSION_TYPES.map((m) => m.value));
const AXIS_VALUES = new Set(DGAP_OPERATIONAL_AXES.map((a) => a.value));

export function normalizeMissionType(v: string | undefined): (typeof DGAP_MISSION_TYPES)[number]["value"] {
  if (!v) return DGAP_MISSION_TYPES[0].value;
  if (MISSION_VALUES.has(v as any)) return v as (typeof DGAP_MISSION_TYPES)[number]["value"];
  return LEGACY_MISSION_TYPE_MAP[v] ?? DGAP_MISSION_TYPES[0].value;
}

export function normalizeOperationalAxis(v: string | undefined): (typeof DGAP_OPERATIONAL_AXES)[number]["value"] {
  if (!v) return DGAP_OPERATIONAL_AXES[0].value;
  if (AXIS_VALUES.has(v as any)) return v as (typeof DGAP_OPERATIONAL_AXES)[number]["value"];
  return LEGACY_OPERATIONAL_AXIS_MAP[v] ?? DGAP_OPERATIONAL_AXES[0].value;
}

/** Création directe de tâche (admin + encadrement) — compat legacy */
const LEGACY_TASK_DIRECT_CREATE = ["Super Admin", "Admin", "Superviseur", "Quality Control"] as const;

/** Création directe — codes DGAP */
export const TASK_DIRECT_CREATE_ROLES: string[] = [
  ...ADMIN_UI_ROLES,
  "DGAP-INS",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
  "DGAP-SUR",
  "DGAP-CON",
];

export function canDirectCreateTask(role: string | undefined): boolean {
  if (!role) return false;
  if ((LEGACY_TASK_DIRECT_CREATE as readonly string[]).includes(role)) return true;
  return TASK_DIRECT_CREATE_ROLES.includes(role);
}

/** Demande de création (encadrement, hors admins centraux) */
const LEGACY_TASK_REQUEST = ["Superviseur", "Quality Control"] as const;
const TASK_REQUEST_CREATION_ROLES: string[] = ["DGAP-SUR", "DRAP-OFF", "ETS-ADJ", "DGAP-CON"];

export function canRequestTaskCreation(role: string | undefined): boolean {
  if (!role) return false;
  if ((LEGACY_TASK_REQUEST as readonly string[]).includes(role)) return true;
  return TASK_REQUEST_CREATION_ROLES.includes(role);
}

/** Assignation de tâches à d’autres utilisateurs */
const LEGACY_TASK_ASSIGN = ["Superviseur", "Quality Control"] as const;
const TASK_ASSIGN_ROLES: string[] = [
  "DGAP-INS",
  "DRAP-DIR",
  "DRAP-OFF",
  "ETS-DIR",
  "ETS-ADJ",
  "DGAP-SUR",
  "DGAP-CON",
];

export function canAssignTasksRole(role: string | undefined): boolean {
  if (!role) return false;
  if ((LEGACY_TASK_ASSIGN as readonly string[]).includes(role)) return true;
  return TASK_ASSIGN_ROLES.includes(role);
}
