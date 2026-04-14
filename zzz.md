LIGNE_DIRECTRICE_STRATEGIE_LIVE.md
1) Vision Produit (non négociable)
Application de pointage institutionnelle, simple, fiable, sécurisée, en temps réel.

Principes :

Priorité au pointage et aux fonctions indispensables.
Une seule source de vérité : PostgreSQL.
Flux unique : Frontend -> API -> DB (pas de logique métier critique en localStorage).
Données visibles en UI = données API/DB actuelles.
Aucun contournement “demo” actif en production.
2) Objectif “LIVE 100%”
Tout KPI, compteur, liste, statut, action utilisateur doit être :

lu depuis l’API backend,
écrit via API backend,
persisté en DB,
restitué à chaud (polling ou websocket),
traçable (logs techniques + journaux métier).
3) Périmètre Fonctionnel Essentiel (MVP Pointage)
Garder visible dans la navigation :

Accueil (dashboard rôle)
Pointage / Tâches
Authentification (password, QR, biométrie si activée)
Profil (minimum)
Administration minimale (users/roles uniquement pour admins)
Masquer par défaut (hors besoin explicite) :

modules annexes complexes (catalogues, imports avancés, workflows non pointage, pages doublons, features expérimentales).
4) Règles d’Architecture (obligatoires)
4.1 Frontend
Interdiction de mock implicite en dev.
VITE_USE_MOCK=true uniquement pour tests ciblés.
Pas de “state métier durable” en localStorage (hors préférences UI et token/session).
Tous services API passent par un client unique (apiClient) avec :
gestion erreurs homogène,
headers auth standards,
logs dev discrets.
4.2 Backend
Chaque route métier :
validation d’entrée,
authn/authz,
requêtes SQL paramétrées,
erreurs normalisées.
Créer des endpoints explicites pour chaque besoin front réel.
Aucune route placeholder en production (return [] interdit).
4.3 Base de données
Schéma explicite, index sur colonnes de recherche fréquente.
Contraintes de cohérence (unique, not null, FK) selon domaine.
Migrations versionnées, idempotentes.
5) Sécurité (priorité absolue)
5.1 Authentification
Password:
bcrypt obligatoire (password_hash).
retirer fallback demo (Init@id, codes rôle) en production.
JWT:
secret fort, rotation possible, TTL cohérent.
Sessions:
cookie httpOnly, secure en prod, sameSite adapté.
5.2 Autorisation
Middleware global requireAuth pour toutes routes métier.
Contrôle de rôle/permission endpoint par endpoint.
Interdire endpoints d’enrôlement (QR/face) sans vérification d’identité/propriété.
5.3 Surface d’attaque
CORS strict (whitelist exacte, pas de match “contains” permissif).
Rate-limit sur auth et endpoints sensibles.
Helmet actif.
Messages d’erreur prod non verbeux (pas de stack SQL).
5.4 Secrets
Aucun secret en git.
.env.production non versionné.
Rotation immédiate si exposition.
6) Contrat API-Frontend (single source of truth)
Pour chaque écran :

définir endpoint(s) consommés,
payload demandé,
payload renvoyé,
erreurs attendues (4xx/5xx),
état de chargement/empty/error UI.
Interdits :

endpoint non existant appelé par le front,
shape JSON ambigu ou variable sans versionning.
7) Stratégie Temps Réel
Niveaux :

Live pull (polling court) pour KPIs simples.
Live push (Socket.IO) pour événements critiques :
nouveau pointage,
changement statut tâche,
notifications admin.
Règle :

L’UI ne doit jamais afficher un “compteur figé” sans timestamp de mise à jour.
8) UX / Design Institutionnel
Branding unifié : nom, logo, couleurs, typographie.
Menu sur une seule ligne desktop (pas de wrapping).
Mobile : navigation courte, claire, orientée tâches.
Hiérarchie visuelle sobre (pas de surcharge).
Accessibilité :
focus visible,
skip link,
contrastes suffisants,
prefers-reduced-motion.
9) Simplification Navigation (politique)
Un seul système de nav principal.
Supprimer routes doublons, pages orphelines, variantes mortes.
Garder max 5 entrées primaires par rôle.
Tout le reste derrière “Plus” pour admins uniquement si nécessaire.
10) Plan d’Exécution par Phases
Phase A — Stabilisation Live Core
Désactiver mocks implicites.
Monter routes manquantes critiques (/users, /stats/dashboard, etc.).
Brancher dashboard admin sur data live.
Build vert + smoke tests.
Phase B — Contrat API complet
Compléter CRUD tasks/projets réellement utilisé par le front.
Supprimer appels front vers endpoints inexistants.
Harmoniser DTOs.
Phase C — Sécurité forte
Middleware auth global.
Autorisation par rôle.
durcissement QR/face enroll/login.
CORS strict + rate limits ciblés.
Phase D — UX pointage only
Nettoyage menu/logo/header.
suppression modules non essentiels visibles.
audit responsive mobile/desktop.
Phase E — Observabilité & Ops
logs structurés,
healthcheck réel (db down => status ko),
métriques de latence/errors,
alerting minimal.
11) Définition de “Done” (DoD)
Une fonctionnalité est “done” seulement si :

endpoint backend existe et est protégé,
test manuel front validé (success/empty/error),
persistance DB vérifiée,
UI reflète la donnée réelle,
aucun fallback mock actif en prod,
build passe,
aucun lint bloquant.
12) Checklists Opérationnelles
12.1 Avant merge

npm run build
OK

routes appelées par le front existent

auth/authz vérifiés

pas de secret commité

pas de mock forcé actif
12.2 Avant déploiement

variables env prod complètes

migrations appliquées

smoke test login réel

smoke test KPI live

cache browser/CDN purge si chunks changés
12.3 Après déploiement

monitor erreurs 5xx

vérifier latence endpoints critiques

contrôler cohérence chiffres UI vs DB

rollback plan prêt
13) Politique Anti-Régression
Toute nouvelle page doit préciser :
source des données (endpoint exact),
permission d’accès,
fallback UX.
Interdiction d’introduire une dépendance mock dans une page prod sans feature flag explicite.
Revue obligatoire des routes au moindre ajout de menu.
14) Conventions Techniques
API pathing cohérent (/api/<resource>).
Noms clairs (usersTotal, loginsToday, etc.).
Types front stricts alignés backend.
Dates en ISO 8601.
IDs en string côté front.
15) Gouvernance
Owner produit: décide du périmètre visible.
Owner tech: garantit la chaîne live E2E.
Rituels :
audit hebdo des endpoints “mock vs live”,
audit mensuel sécurité,
revue UX trimestrielle simplification.
16) Priorités immédiates (ordre impératif)
sécuriser auth/enroll (QR/face + middleware auth),
finaliser endpoints réellement appelés par front,
retirer mocks implicites partout,
simplifier nav au strict pointage,
valider chiffres live en prod (Render/Vercel/Supabase).
17) Règle d’or
Si une donnée affichée n’est pas traçable jusqu’à une requête DB via API, elle est considérée non fiable et doit être corrigée.

18) Prochaine Direction (90 jours)
Cap stratégique
Passer de “application fonctionnelle hybride” à plateforme de pointage production-grade :

100% live data,
sécurité durcie,
UX ultra-simple orientée opération terrain,
exploitation fiable (monitoring + runbook).
19) Plan Directeur en 3 Horizons
Horizon 1 — 0 à 15 jours (Stabilisation immédiate)
But: éliminer les risques critiques et garantir un socle live.

Fermer toutes les failles authz sur QR/face enroll/login.
Appliquer auth middleware global sur routes métier.
Brancher/activer endpoints manquants déjà codés (/stats, /users).
Retirer mocks implicites partout (feature flag unique).
Corriger navigation cassée (routes invalides, doublons, wrapping menu).
Déployer correctifs + smoke tests prod.
Livrables

patch sécurité V1,
matrice endpoint front->back validée,
menu simplifié V1,
rapport “mock remaining = 0 sur flux critiques”.
Horizon 2 — 15 à 45 jours (Industrialisation fonctionnelle)
But: couvrir les contrats API réels et assainir la dette.

Compléter les APIs tasks/projets réellement utilisées par le front.
Uniformiser DTOs/erreurs HTTP.
Migrer les pages encore localStorage/mock vers API+DB.
Ajouter tests d’intégration endpoint par endpoint.
Mettre en place websocket sur événements clés (pointage/statut/notifs).
Livrables

API contract v1 figé,
dashboards/kpis entièrement live,
jeu de tests API automatisé,
flux temps réel v1.
Horizon 3 — 45 à 90 jours (Scale & Gouvernance)
But: fiabilité long terme et capacité d’évolution.

Observabilité complète (logs structurés, metrics, alertes).
CI/CD avec gates qualité/sécurité.
Runbook incident + procédures rotation secrets.
Refactor navigation/rôles en modules maintenables.
Documentation d’architecture et standards d’équipe.
Livrables

SLO/SLA internes,
dashboards ops (latence, 5xx, auth failures),
playbook d’exploitation,
guide onboarding dev.
20) Priorisation Exécutable (ordre de tir)
P0 (immédiat, bloquant prod)
authz enroll QR/face
suppression fallback passwords demo en prod
middleware auth global
CORS strict + secrets obligatoires
P1 (prochain sprint)
endpoints manquants tasks/projects/dashboard
retrait final mocks pages critiques
normalisation navigation “pointage-first”
P2 (après stabilisation)
websocket live events
perf/optimisation bundles
observabilité avancée + tests de charge
21) KPI de pilotage (direction produit/tech)
KPI techniques
% écrans live (objectif 100%)
% endpoints couverts par tests (objectif >80%)
taux 5xx (<1%)
latence p95 endpoints critiques (<400ms)
KPI produit
temps moyen de connexion
taux d’erreur login
taux d’usage des fonctionnalités coeur (pointage/tâches)
abandon navigation (clics vers pages non nécessaires)
KPI sécurité
nombre de routes sensibles sans auth (objectif 0)
âge moyen des secrets
incidents auth/permission par semaine
22) Architecture Cible (prochaine direction technique)
Frontend: UI + orchestration, zéro logique métier persistante locale.
API: couche métier unique, validation stricte, authz centralisée.
DB: source de vérité, schéma versionné.
Realtime: bus événements via Socket.IO.
Ops: CI/CD + monitoring + alerting.
23) Règle de décision produit (anti-dérive)
Toute nouvelle fonctionnalité doit répondre “oui” à ces 4 points :

utile pour le pointage/opérations quotidiennes ?
branchée live API+DB ?
sécurisée par rôle ?
mesurable (KPI/usage/erreurs) ?
Si non: backlog, pas de mise en prod.

24) Prochain Sprint (proposé, prêt à exécuter)
Sprint “Live Lockdown”
ticket 1: sécuriser authBio/authQr enroll
ticket 2: auth middleware + RBAC routes
ticket 3: brancher /api/stats/dashboard + /api/users partout
ticket 4: remplacer derniers mock*Service critiques
ticket 5: simplifier menu à 5 entrées max par rôle
ticket 6: tests smoke e2e login + dashboard + task flow
Definition of Ready sprint: endpoints définis + DTO validés + permissions listées.
Definition of Done sprint: build vert + smoke prod + métriques OK 48h.

25) Annexes Exécution (templates prêts)
25.1 Template “Contrat endpoint”
Endpoint:
Méthode:
Auth requise:
Rôles autorisés:
Request schema:
Response schema:
Codes erreur:
Source DB:
Écran consommateur:
Test(s) associé(s):
25.2 Template “Rapport de mise en prod”
Version:
Date/heure:
Changement principal:
Migrations:
Variables env modifiées:
Résultat smoke tests:
Incident observé:
Décision rollback/keep:
25.3 Template “Audit live screen”
Écran:
Endpoint(s) appelés:
Donnée réellement DB-backed? (oui/non)
Fallback local actif? (oui/non)
Statut final: Live / Partiel / Mock