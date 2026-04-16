/**
 * Libellés français pour les codes de rôle (affichage UI).
 * Les codes techniques restent stockés en base.
 */

const ROLE_LABELS_FR: Record<string, string> = {
  // Legacy
  "Super Admin": "Super administrateur",
  Admin: "Administrateur",
  Superviseur: "Superviseur",
  "Quality Control": "Contrôle qualité",
  "Chef de projet": "Chef de projet",
  Téléopérateur: "Téléopérateur",
  TA: "Téléopérateur avancé",
  MSU: "MSU",
  Field: "Terrain",
  "DP/Scripting": "DP / Scripting",

  // DGAP — services centraux
  "DGAP-DIR": "Directeur général adjoint (DGAP)",
  "DGAP-DC-AJ": "Direction centrale — Affaires juridiques, planification & statistiques",
  "DGAP-DC-RH": "Direction centrale — Ressources humaines",
  "DGAP-DC-SEC": "Direction centrale — Sécurité pénitentiaire",
  "DGAP-DC-RS": "Direction centrale — Réinsertion sociale",
  "DGAP-DC-FIN": "Direction centrale — Finances, budget & matériel",
  "DGAP-INS": "Inspection interne des services pénitentiaires",
  "DGAP-CON": "Contrôle interne",
  "DGAP-AA": "Affaires administratives",
  "DGAP-SUR": "Supervision centrale",
  "DGAP-SEC": "Secrétariat général",
  "DGAP-CHA": "Chargé de mission",

  // DRAP
  "DRAP-DIR": "Directeur régional (DRAP)",
  "DRAP-OFF": "Officier de sécurité / pénitentiaire (DRAP)",
  "DRAP-COM": "Communication / coordination (DRAP)",
  "DRAP-SEC": "Secrétariat (DRAP)",

  // Établissement
  "ETS-DIR": "Directeur d’établissement",
  "ETS-ADJ": "Directeur adjoint",
  "ETS-GFC": "Gestionnaire financier & comptable",
  "ETS-GRE": "Greffe / registre",
  "ETS-CC": "Chef de corps / sécurité",
  "ETS-COM": "Communication locale",
  "ETS-INF": "Informatique / systèmes",
};

/**
 * Retourne un libellé lisible pour un code de rôle, ou le code si inconnu.
 */
export function formatRoleLabel(role: string | null | undefined): string {
  if (!role || !role.trim()) return "—";
  const trimmed = role.trim();
  return ROLE_LABELS_FR[trimmed] ?? trimmed;
}
