# Traceability - Live Lockdown

Date: 2026-04-14
Scope: Stabilisation LIVE, securite, contrats API critiques, retrait des mocks implicites sur flux critiques.

## 1) Objectif

Ce document sert de journal de traçabilité des changements appliques pour passer l'application vers un mode "live-first" fiable:
- data UI branchee API + DB,
- securite auth/authz renforcee,
- suppression des fallback mock implicites sur les flux critiques.

## 2) Changements backend appliques

### 2.1 Securite et middleware

- Ajout `server/middleware/auth.js`
  - `requireAuth`: validation JWT via header `Authorization: Bearer <token>`
  - `requireRoles`: garde RBAC par endpoint

### 2.2 Durcissement CORS

- `server/index.js`
  - suppression du fallback permissif sur origine vercel
  - conservation whitelist stricte via `CORS_ORIGIN`

### 2.3 Endpoints proteges

- `server/routes/stats.js`
  - `GET /api/stats/dashboard` protege par `requireAuth` + `requireRoles`
- `server/routes/usersList.js`
  - protection admin sur toutes les routes users
- `server/routes/authQr.js`
  - `POST /api/auth/qr/enroll` protege et controle de propriete
- `server/routes/authBio.js`
  - `POST /api/auth/face/enroll` protege et controle de propriete

### 2.4 Secret management auth

- `server/routes/authPassword.js`
- `server/routes/authQr.js`
- `server/routes/authBio.js`
  - usage de `loadEnv()` pour JWT secret/TTL (au lieu de fallback hardcode direct)

### 2.5 Contrat API users complete (DB-backed)

Fichier: `server/routes/usersList.js`

Routes implementees:
- `GET /api/users`
- `GET /api/users/:id`
- `POST /api/users`
- `PUT /api/users/:id`
- `DELETE /api/users/:id`
- `PATCH /api/users/:id/status`
- `PATCH /api/users/:id/role`
- `POST /api/users/:id/reset-password`
- `GET /api/users/role/:role`
- `GET /api/users/search?q=...`

Notes:
- hash mot de passe via `bcrypt`
- erreurs HTTP normalisees (400/404/409/500)

### 2.6 Contrat API tasks critiques complete (DB-backed)

Fichier: `server/routes/tasks.js`

Routes implementees:
- `GET /api/tasks` (auth)
- `POST /api/tasks`
- `PUT /api/tasks/:id`
- `PATCH /api/tasks/:id/status`
- `PATCH /api/tasks/:id/assign`
- `DELETE /api/tasks/:id`

## 3) Changements frontend appliques

### 3.1 Live-first user service

Fichier: `src/services/api/userService.ts`
- retrait des branches `USE_MOCK` sur operations critiques
- appels forces vers API backend

### 3.2 Live-first task service

Fichier: `src/services/api/taskService.ts`
- retrait des branches `USE_MOCK` sur operations critiques
- appels forces vers API backend

### 3.4 Tasks page live-first

Fichier: `src/pages/tasks/TasksPage.tsx`
- chargement des taches via `taskService.getTasks()`
- creation via `taskService.createTask()`
- mise a jour du statut via `taskService.updateTaskStatus()`
- assignation via `taskService.assignTask()`
- chargement des utilisateurs assignables via `userService.getUsers()` (si role autorise)

### 3.3 Admin dashboard

Fichier: `src/pages/admin/AdminDashboard.tsx`
- suppression utilisateur branchee sur API reelle (`userService.deleteUser`)
- creation de tache depuis demande branchee sur API (`taskService.createTask`)
- stats overview branchees sur `/stats/dashboard`
- suppression des `window.location.reload()` dans les flux demandes admin
- ajout d'un refresh cible (`refreshLiveOverview`) pour rafraichir users + stats sans rechargement global

## 4) Validation et preuves d'execution

Commandes executees:
- verification syntaxe backend:
  - `node --check server/routes/usersList.js`
  - `node --check server/routes/tasks.js`
  - `node --check server/middleware/auth.js`
- build front:
  - `npm run build`

Resultat:
- build OK
- lints cibles OK sur fichiers modifies

## 5) Risques restants identifies

- certains modules non critiques utilisent encore des services mock (hors flux critiques)
- certaines sections admin utilisent des donnees locales en attente de migration complete
- routes annexes non MVP restent presentes (doivent etre masquees/simplifiees selon la politique navigation)

## 6) Prochaines etapes (ordre recommande)

1. Remplacer `window.location.reload()` dans l'admin par refresh data ciblé API.
2. Finaliser retrait mock sur modules encore visibles en prod.
3. Stabiliser contrat API dashboard/activities/comments/attachments si ecrans actifs.
4. Ajouter tests smoke e2e:
   - login
   - dashboard admin live
   - CRUD users
   - CRUD tasks
5. Ajouter check de traçabilité "UI chiffre = API = DB".

## 8) Migration zero-mock executee

Changements executes pour supprimer la dependance runtime aux mocks:

- Backend
  - ajout `server/routes/userRequests.js` (`/api/user-requests`)
  - ajout `server/routes/taskRequests.js` (`/api/task-requests`)
  - ajout `server/routes/supervisorTa.js` (`/api/supervisor-ta`)
  - extension schema auto-sync:
    - `user_creation_requests`
    - `task_creation_requests`
    - `supervisor_ta_assignments`
    - `task_comments`
    - `task_attachments`
  - extension `server/routes/tasks.js`:
    - `GET /api/tasks/:id`
    - `POST /api/tasks/:id/comments`
    - `DELETE /api/tasks/:id/comments/:commentId`
    - `POST /api/tasks/:id/attachments` (501 explicite)
    - `DELETE /api/tasks/:id/attachments/:attachmentId`

- Frontend
  - `src/services/api/taskService.ts`: retrait complet des branches `USE_MOCK`
  - `src/services/api/authService.ts`: login force sur API backend (plus de mock auth)
  - `src/main.tsx`: suppression initialisation MSW/mock
  - conversion des anciens services `mock*` en adaptateurs live API (meme signatures):
    - `mockUserService.ts`
    - `mockTaskService.ts`
    - `mockUserRequestService.ts`
    - `mockTaskRequestService.ts`
    - `mockSupervisorTAService.ts`
  - suppression fichiers infra mock non utilises:
    - `src/services/api/liveMode.ts`
    - `src/services/api/mockAuthService.ts`
    - `src/mocks/index.ts`
    - `src/mocks/browser.ts`
    - `src/mocks/handlers.ts`
    - `src/mocks/projectHandlers.ts`

Validation:
- `node --check` routes backend: OK
- `npm run build`: OK

## 7) Definition of Done locale (lot actuel)

Un lot est considere "done" si:
- endpoint backend existe et est protege,
- front appelle un endpoint reel,
- donnee persiste en DB (si ecriture),
- `npm run build` passe,
- aucun lint bloquant sur fichiers modifies.

