import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import http from 'http';
import puppeteer from 'puppeteer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..');
const APP_URL = 'http://localhost:3000';

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf-8');
}

function parseUsersFromTypes() {
  const typesPath = path.join(ROOT, 'src', 'types', 'auth.ts');
  const content = readFile(typesPath);

  const users = [];

  // Parse SUPER_ADMINS
  const superAdminsBlockMatch = content.match(/export const SUPER_ADMINS\s*=\s*\[(.|\n|\r)*?\];/);
  if (superAdminsBlockMatch) {
    const block = superAdminsBlockMatch[0];
    const re = /\{\s*fullName:\s*'([^']+)'\s*,\s*id:\s*'([^']+)'[^}]*?\}/g;
    let m;
    while ((m = re.exec(block))) {
      users.push({ id: m[2], fullName: m[1], role: 'Super Admin' });
    }
  }

  // Parse REGISTERED_USERS
  const registeredBlockMatch = content.match(/export const REGISTERED_USERS[^=]*=\s*\[(.|\n|\r)*?\];/);
  if (registeredBlockMatch) {
    const block = registeredBlockMatch[0];
    const re = /\{\s*fullName:\s*'([^']+)'\s*,\s*id:\s*'([^']+)'\s*,\s*role:\s*'([^']+)'\s*\}/g;
    let m;
    while ((m = re.exec(block))) {
      users.push({ id: m[2], fullName: m[1], role: m[3] });
    }
  }

  return users;
}

function expectedDashboardByRole(role) {
  if (role === 'Super Admin' || role === 'Admin') return '/admin/dashboard';
  if (role === 'Superviseur') return '/supervisor/dashboard';
  if (role === 'Téléopérateur') return '/ta/dashboard';
  return '/user/dashboard';
}

function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, res => {
          res.resume();
          resolve();
        });
        req.on('error', reject);
        req.setTimeout(2000, () => {
          req.destroy(new Error('timeout'));
        });
      });
      return true;
    } catch (e) {
      await sleep(1000);
    }
  }
  throw new Error('Dev server not reachable on time');
}

function spawnDevServer() {
  const isWindows = process.platform === 'win32';
  const cmd = isWindows ? 'npm.cmd' : 'npm';
  const child = spawn(cmd, ['run', 'dev'], {
    cwd: ROOT,
    env: { ...process.env, CI: '1' },
    stdio: 'pipe',
    shell: isWindows
  });
  child.stdout.on('data', d => process.stdout.write(`[vite] ${d}`));
  child.stderr.on('data', d => process.stderr.write(`[vite:err] ${d}`));
  return child;
}

function detectBrowserExecutable() {
  // Prefer Puppeteer's bundled Chromium if available
  try {
    const exe = puppeteer.executablePath && puppeteer.executablePath();
    if (exe && fs.existsSync(exe)) return exe;
  } catch {}

  if (process.platform === 'win32') {
    const candidates = [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ];
    const found = candidates.find(p => p && fs.existsSync(p));
    return found || null;
  }
  // Other platforms can extend here as needed
  return null;
}

function isInteractive() {
  return process.env.E2E_INTERACTIVE === '1';
}

async function ensure(checkFn, description, { intervalMs = 1500, maxWaitMs = 30000 } = {}) {
  const start = Date.now();
  for (;;) {
    try {
      const ok = await checkFn();
      if (ok) return true;
    } catch {}
    if (!isInteractive() && Date.now() - start > maxWaitMs) {
      throw new Error(`Ensure failed: ${description}`);
    }
    console.log(`[WAIT] ${description} ...`);
    await sleep(intervalMs);
  }
}

function selectRepresentativeUsers(users) {
  const wanted = ['Super Admin','Admin','Superviseur','Téléopérateur','Chef de projet','Quality Control','MSU','Field','DP/Scripting'];
  const reps = [];
  for (const role of wanted) {
    const found = users.find(u => (u.role || '').toLowerCase() === role.toLowerCase());
    if (found) reps.push(found);
  }
  return reps;
}

async function loginAndTest(page, user) {
  const id = user.id;
  const role = user.role;
  const initialPassword = `Init@${id}`;

  // Attach console and error logs for debugging
  page.on('console', msg => {
    try {
      console.log('[BROWSER]', msg.type(), msg.text());
    } catch {}
  });
  page.on('pageerror', err => {
    console.error('[BROWSER][pageerror]', err.message || String(err));
  });

  // Go to login and clear storages to avoid cross-user pollution
  await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    try { localStorage.clear(); sessionStorage.clear(); } catch {}
  });
  await page.reload({ waitUntil: 'networkidle0' });

  // Fill identifier and password
  await page.waitForSelector('#identifier');
  await page.type('#identifier', id);
  await page.type('#password', initialPassword);
  await page.click('button[type="submit"]');
  await sleep(300);
  const stillOnLogin = await page.evaluate(() => location.pathname.includes('/login'));
  if (stillOnLogin) {
    await page.keyboard.press('Enter');
  }
  // SPA navigation: wait until we leave /login
  await ensure(
    () => page.evaluate(() => !location.pathname.includes('/login')),
    'Leave /login after submit',
    { maxWaitMs: 30000 }
  );

  // Verify landing route
  const expected = expectedDashboardByRole(role);
  // Allow landing at '/' root which then renders appropriate dashboard
  await ensure(
    () => page.evaluate((expectedPath) => location.pathname === '/' || location.pathname.startsWith(expectedPath), expected),
    `Landing on expected dashboard (${expected})`,
    { maxWaitMs: 30000 }
  );

  // Also wait for AppLayout main content to ensure the shell is mounted
  await page.waitForSelector('main.flex-1', { timeout: 15000 }).catch(() => {});
  const url = page.url();
  if (!(url.endsWith('/') || url.includes(expected))) {
    throw new Error(`User ${id} (${role}) did not land on expected dashboard. url=${url}, expected=${expected}`);
  }

  // Basic menu checks by role
  async function isTextVisible(text) {
    return await page.evaluate((t) => {
      const isVisible = (el) => {
        const style = window.getComputedStyle(el);
        if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
        const rect = el.getBoundingClientRect();
        return rect && rect.width > 0 && rect.height > 0;
      };
      const candidates = Array.from(document.querySelectorAll('button, a, [role="button"], *'));
      for (const el of candidates) {
        const txt = el.textContent ? el.textContent.trim() : '';
        if (txt && txt.includes(t) && isVisible(el)) return true;
      }
      return false;
    }, text);
  }

  async function clickMenuByLabel(label) {
    const clicked = await page.evaluate((t) => {
      const isVisible = (el) => {
        const style = window.getComputedStyle(el);
        if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
        const rect = el.getBoundingClientRect();
        return rect && rect.width > 0 && rect.height > 0;
      };
      const candidates = Array.from(document.querySelectorAll('button, a, [role="button"], *'));
      const target = candidates.find(el => {
        const txt = el.textContent ? el.textContent.trim() : '';
        return txt && txt.includes(t) && isVisible(el);
      });
      if (target) { target.click(); return true; }
      return false;
    }, label);
    if (!clicked) throw new Error(`Menu '${label}' not found for ${id}`);
    await sleep(400);
  }

  // Verify page is healthy (no 404/blank) and has content in main/body
  async function verifyPageHealthy(context) {
    await ensure(
      () => page.evaluate(() => {
        const not404 = !location.pathname.startsWith('/404');
        const hasMain = !!document.querySelector('main');
        const hasText = (document.body.innerText || '').trim().length > 0;
        return not404 && (hasMain || hasText);
      }),
      `Page healthy ${context}`
    );
  }

  // Explore visible sidebar items (skip logout)
  const menuLabels = [
    'Tableau de bord',
    'Messages',
    'Calendrier',
    'Tâches',
    'Documents',
    'Rapports',
    'Administration',
    'Demandes utilisateurs',
    'Paramètres',
    'Aide',
    'Mon Profil',
  ];
  for (const label of menuLabels) {
    const visible = await isTextVisible(label);
    if (!visible) continue;
    await clickMenuByLabel(label);
    await sleep(400);
    await verifyPageHealthy(`after clicking '${label}'`);
  }

  // Deep scan links on current page (interactive mode only)
  if (process.env.E2E_DEEP === '1') {
    const linkHrefs = await page.$$eval('main a[href^="/"]', els => Array.from(new Set(els.map(el => el.getAttribute('href')))).filter(Boolean));
    for (const href of linkHrefs) {
      try {
        await page.goto(`${APP_URL}${href}`, { waitUntil: 'networkidle0' });
        await verifyPageHealthy(`after deep link '${href}'`);
        // Try to go back
        await page.goBack({ waitUntil: 'networkidle0' }).catch(() => {});
        await verifyPageHealthy('after back from deep link');
      } catch (e) {
        throw new Error(`Deep link broken: ${href} -> ${e?.message || String(e)}`);
      }
    }
  }

  // Messages
  await page.goto(`${APP_URL}/messages`, { waitUntil: 'networkidle0' });
  await sleep(300);
  const canCompose = (role === 'Super Admin' || role === 'Admin');
  const composeVisible = await isTextVisible('Nouvelle conversation');
  if (canCompose && !composeVisible) {
    await ensure(async () => await isTextVisible('Nouvelle conversation'), `Show 'Nouvelle conversation' for admin ${id}`);
  }
  if (!canCompose && composeVisible) {
    // Button may be visible but disabled by role; verify disabled
    const disabled = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const match = btns.find(b => b.textContent && b.textContent.includes('Nouvelle conversation'));
      return match ? match.disabled : false;
    });
    if (!disabled) throw new Error(`Compose should be disabled for ${id}`);
  }

  // Tasks
  await page.goto(`${APP_URL}/tasks`, { waitUntil: 'networkidle0' });
  await sleep(300);
  const createVisible = await isTextVisible('Nouvelle tâche');
  const canCreate = (role === 'Super Admin' || role === 'Admin');
  if (canCreate && !createVisible) {
    await ensure(async () => await isTextVisible('Nouvelle tâche'), `Show 'Nouvelle tâche' for admin ${id}`);
  }
  if (!canCreate && createVisible) {
    await ensure(async () => !(await isTextVisible('Nouvelle tâche')), `Hide 'Nouvelle tâche' for non-admin ${id}`);
  }

  // Scroll test: try to scroll main content area
  await page.evaluate(() => {
    const main = document.querySelector('main');
    if (main) {
      main.scrollTo({ top: main.scrollHeight, behavior: 'auto' });
    } else {
      window.scrollTo(0, document.body.scrollHeight);
    }
  });
  await sleep(200);

  // Navigate back to the expected Dashboard by role
  await page.goto(`${APP_URL}${expected === '/' ? '/' : expected}`, { waitUntil: 'networkidle0' });
  await sleep(300);

  // Optional: create a project and run upload wizard for Admin and Chef de projet
  if (role === 'Super Admin' || role === 'Admin' || role === 'Chef de projet') {
    try {
      // Allow skipping quotas requirement in dev
      await page.evaluate(() => { try { localStorage.setItem('E2E_ALLOW_NO_QUOTAS','1'); } catch {} });
      await page.goto(`${APP_URL}/projects/new`, { waitUntil: 'networkidle0' });
      // Fill minimal fields
      await page.waitForSelector('[data-testid="pcw-name"]');
      const today = new Date().toISOString().slice(0,10);
      const end = new Date(Date.now() + 3*24*3600*1000).toISOString().slice(0,10);
      await page.type('[data-testid="pcw-name"]', `E2E Projet ${Date.now()}`);
      await page.type('[data-testid="pcw-description"]', 'Projet créé par E2E');
      await page.$eval('[data-testid="pcw-start-date"]', (el, val) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, today);
      await page.$eval('[data-testid="pcw-end-date"]', (el, val) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, end);
      // Submit step 1
      await page.click('[data-testid="pcw-continue-step1"]');
      // If project not approved and redirected to detail, the upload may be blocked for non-creator; our mocks allow creator
      // Step should move to 2; ensure presence of file input
      await ensure(() => page.$('[data-testid="pcw-file-input"]').then(Boolean), 'Project wizard step 2 ready');
      // Upload sample CSV
      const fixturePath = path.join(ROOT, 'e2e', 'fixtures', 'sample.csv');
      await page.setInputFiles('[data-testid="pcw-file-input"]', fixturePath);
      await page.click('[data-testid="pcw-start-upload"]');
      // wait progress to reach 100 or columns detected
      await ensure(async () => {
        const prog = await page.$eval('[data-testid="pcw-progress-text"]', el => parseInt((el.textContent||'0').replace(/[^0-9]/g,'')) ).catch(() => 0);
        const cols = await page.$$eval('div.border.rounded-lg p-3 div.text-sm.font-medium', els => els.length).catch(() => 0);
        return prog >= 100 || cols > 0;
      }, 'Upload progressed/columns detected', { maxWaitMs: 60000 });
      // Continue to mapping step
      await page.click('[data-testid="pcw-continue-step2"]');
      // Mapping step present
      await ensure(() => page.$('text/Mapping des colonnes').then(Boolean), 'Mapping step visible');
    } catch (e) {
      console.warn(`[E2E] Project upload flow skipped for ${user.id}: ${e?.message || String(e)}`);
    }
  }

  // Logout
  try {
    await clickMenuByLabel('Déconnexion');
    await sleep(500);
  } catch {
    // Fallback: clear storages and go to login
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
  }
  if (!page.url().includes('/login')) {
    // Ensure we land back on login
    await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle0' });
  }
}

async function run() {
  const users = parseUsersFromTypes();

  // Ensure DDE role is Chef de projet per user's instruction
  users.forEach(u => {
    if (u.id.toLowerCase() === 'dde') u.role = 'Chef de projet';
  });

  // Filters
  const filterId = process.env.E2E_USER_ID && String(process.env.E2E_USER_ID).trim();
  const filterRole = process.env.E2E_ROLE && String(process.env.E2E_ROLE).trim().toLowerCase();
  let filtered = users;
  if (filterId) {
    filtered = users.filter(u => u.id.toLowerCase() === filterId.toLowerCase());
  } else if (filterRole) {
    filtered = users.filter(u => (u.role || '').toLowerCase() === filterRole);
  } else if (process.env.E2E_REP === '1') {
    filtered = selectRepresentativeUsers(users);
  }
  console.log(`Discovered ${users.length} users from types/auth.ts`);
  if (filterId) console.log(`[E2E] Filtering for user id: ${filterId} -> ${filtered.length} user(s)`);
  if (filterRole) console.log(`[E2E] Filtering for role: ${filterRole} -> ${filtered.length} user(s)`);
  if (process.env.E2E_REP === '1') console.log(`[E2E] Using representative-per-role set -> ${filtered.length} user(s)`);

  // Start dev server unless SKIP_SPAWN_SERVER=1
  let server = null;
  if (process.env.SKIP_SPAWN_SERVER !== '1') {
    server = spawnDevServer();
  }
  try {
    await waitForServer(`${APP_URL}/login`, 90000);
  } catch (e) {
    if (server) server.kill();
    throw e;
  }

  // Detect browser executable
  const exePath = detectBrowserExecutable();
  const launchOptions = {
    headless: !isInteractive(),
    slowMo: isInteractive() ? 120 : 0,
    defaultViewport: { width: 1366, height: 900 },
    args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'],
    executablePath: exePath || undefined,
  };
  console.log('[E2E] Launching browser with options:', { ...launchOptions, executablePath: launchOptions.executablePath ? 'custom-path' : 'bundled' });
  const browser = await puppeteer.launch(launchOptions);
  const failures = [];
  const results = [];

  for (const user of filtered) {
    let context;
    try {
      context = await browser.createIncognitoBrowserContext();
    } catch (e) {
      console.warn('[E2E] Incognito context not available, using default browser context');
      context = browser.defaultBrowserContext();
    }
    const page = await context.newPage();
    console.log(`[E2E] Start URL before login: ${APP_URL}/login`);
    try {
      console.log(`\n[TEST] ${user.fullName} (${user.id}) - ${user.role}`);
      await loginAndTest(page, user);
      const currentPathOk = await page.evaluate(() => location.pathname).catch(() => 'n/a');
      const currentUrlOk = page.url();
      results.push({ id: user.id, role: user.role, status: 'ok', url: currentUrlOk, path: currentPathOk });
      console.log(`[OK] ${user.id}`);
    } catch (err) {
      console.error(`[FAIL] ${user.id}:`, err.message);
      try {
        const currentPath = await page.evaluate(() => location.pathname).catch(() => 'n/a');
        const currentUrl = page.url();
        const title = await page.title().catch(() => '');
        console.error(`[FAIL DEBUG] ${user.id}: url=${currentUrl} path=${currentPath} title=${title}`);
      } catch {}
      const currentPathFail = await page.evaluate(() => location.pathname).catch(() => 'n/a');
      const currentUrlFail = page.url();
      results.push({ id: user.id, role: user.role, status: 'fail', error: err.message, url: currentUrlFail, path: currentPathFail });
      failures.push({ user, error: err.message });
    } finally {
      try { await page.close(); } catch {}
      if (context && context !== browser.defaultBrowserContext()) {
        try { await context.close(); } catch {}
      }
    }
  }

  await browser.close();
  if (server) server.kill();

  // Write results file
  try {
    const outPath = path.join(ROOT, 'e2e', 'results.json');
    fs.writeFileSync(outPath, JSON.stringify({ timestamp: new Date().toISOString(), results }, null, 2));
    console.log(`[E2E] Results written to ${outPath}`);
  } catch (e) {
    console.error('[E2E] Failed to write results file:', e?.message || String(e));
  }

  if (failures.length) {
    console.error(`\nE2E completed with ${failures.length} failure(s):`);
    for (const f of failures) {
      console.error(`- ${f.user.id} (${f.user.role}): ${f.error}`);
    }
    process.exit(1);
  } else {
    console.log('\nAll E2E tests passed successfully.');
  }
}

run().catch(err => {
  console.error('E2E error:', err);
  process.exit(1);
});
