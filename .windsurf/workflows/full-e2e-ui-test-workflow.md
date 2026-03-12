---
description: Lance un test E2E complet multi-rôles avec navigation, correction automatique et reporting détaillé.
auto_execution_mode: 3
---

Automate end-to-end UI tests across all user roles (Super Admin, Admin, Superviseur, Chef de projet, Quality Control, Téléopérateur, MSU, Field, DP/Scripting).
The MCP will:

Start the server
Open a browser for real-time visualization
Simulate real user interactions (full parcours utilisateur integral per role: login → dashboard → menu navigation → all buttons/links/actions → validations → logout)
Test all features, buttons, navigation, scroll, back-button, deep-links, forms, permissions, and storage (persistent MDP/users/data)
Validate: no blanks/broken links, role-specific views/actions (e.g., Admin creates/deletes; TA reads only), scroll vertical on lists/tables, fluid UX
Fix broken elements dynamically (e.g., add overflow-y-auto if scroll fails, hide/show buttons per role)
Generate detailed reports (per role: passed/failed steps, screenshots if anomaly, fixes applied)
Use only provided user data (31 users exacts from your list); create initial MDP "user123" on first login if needed, allow change via profile
Temps estimé: ~45-60 min (boucle sur 31 users + scénarios)
Outils: Puppeteer/MCP pour automation (clics XPath/text, waits, asserts URL/content/no errors)

Parcours utilisateur integral intégré par rôle (testé E2E pour chaque user de la liste, aléatoirement par ID/nom/email + MDP initial si first):

Super Admin/Admin (AMN, DTE, GDF, NCE): Login → /admin/dashboard (stats/cards) → Sidebar: Messages (créer/envoi/supprimer msg, scroll liste convos, répondre) → Tâches (créer tâche, assigner à user ID, supprimer, filtrer/scroll table) → Documents (upload/view, scroll) → Rapports (tabs: générer/export, scroll) → Administration (Gestion users: créer/modif/suppr user, valider demandes; Rôles: lister/éditer; Permissions: config checkboxes pour rôles autres (e.g., MSU accès Tâches), save persistent; Paramètres: update app settings) → Paramètres (profil: changer MDP, save) → Mon Profil (update info) → Aide (FAQ/search) → Back-button x3 (no blank/loop) → Scroll all pages → Logout.
Superviseur (SUP001 Josiane, SUP002 Khadim): Login → /supervisor/dashboard (équipe stats) → Sidebar: Demandes (onglets "Mes demandes": submit new TA request, deep-link ?tab=equipe; "Mon équipe": view/add member, scroll table) → Messages (lire/répondre, no create/suppr, scroll) → Tâches (view assignées, assigner à TA via détails, no create, filtrer/scroll) → Documents (view/download, scroll) → Paramètres (profil/MDP change) → Mon Profil → Aide → Accès interdit /admin/* → Unauthorized → Back → Logout.
Chef de projet (DNE, FDE, OKE, ABI, LDE, GDA, HDF, ADO=ado, FSA, ABA=aba, SNE, DDE): Login → /user/dashboard (welcome card + quick links) → Sidebar: Messages (lire/répondre si permis par Admin config, scroll) → Tâches (view assignées si permis, no create/assign, scroll) → Documents (view si permis, scroll) → Paramètres (profil/MDP) → Mon Profil → Aide (si config) → Accès interdit Admin/Superviseur → Unauthorized → Back → Logout. (Permissions testées via Admin config préalable).
Quality Control (QC003 Fatoumata, QC004 Ndeye fatou, QC005 Ndeye Fatou, QC006 Codou): Comme Chef de projet, mais focus QC: Tâches (view/validate quality si assignées et permis, scroll).
Téléopérateur (0360 Moussa, 1029 Marième, 2002 Yaya, 1050 Moise, 1040 Idjatou, 0367 Samba, 0008 Marie, 0365 Oulèye, 0361 Amsatou, 0356 Maimouna, 0331 Thèrèse, 1048 N’goné, 1042 Agnès, 1023 Sarouba, 1016 Abdoulaye, 1047 Fatimata, 0332 Daouda, 0368 Yaye awa, 0104 Maimouna, 0366 Jean-Marc, 1046 Alpha oumar, 0370 Insa, 0354 Moussa, 1045 Bacary, 1043 Hadjiratou, 0358 Adama, 1044 Ndeye Anta, 0001 Madior, 1041 Salimata, 1051 Fatou): Login → /ta/dashboard (tâches assignées summary) → Sidebar: Messages (lire seulement, scroll) → Tâches (view assignées/filtrer/compléter si status, no create/assign, scroll) → Documents (view assignés, scroll) → Paramètres (profil/MDP change only) → Mon Profil (update basique) → No Aide/Rapports → Accès interdit autres → Unauthorized → Back → Logout.
Autres rôles (MSU/Field/DP/Scripting, si users mappés): Comme Chef de projet, avec permissions dynamiques testées (e.g., Admin config avant: accès Tâches lecture pour Field).