import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Composant qui intercepte les événements de navigation pour améliorer
 * le comportement du bouton précédent et éviter les problèmes de navigation
 */
const NavigationHandler = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, getDashboardPath } = useAuth();

  // Intercepte les événements de navigation
  useEffect(() => {
    // Gérer la navigation avec le bouton précédent
    const handlePopState = (event: PopStateEvent) => {
      // Si l'utilisateur n'est pas authentifié et tente d'accéder à une route protégée
      if (!isAuthenticated && location.pathname !== '/login') {
        event.preventDefault();
        navigate('/login', { replace: true });
        return;
      }

      // Si l'utilisateur tente d'accéder à une route qui ne correspond pas à son rôle
      if (isAuthenticated && user) {
        const adminRoutes = ['/admin', '/admin/dashboard', '/admin/user-management', '/admin/roles', '/admin/permissions', '/admin/settings'];
        const supervisorRoutes = ['/supervisor', '/supervisor/dashboard', '/supervisor/requests', '/supervisor/ta'];
        const taRoutes = ['/ta', '/ta/dashboard'];

        // Vérifier si l'utilisateur tente d'accéder à une route non autorisée
        if (
          (user.role !== 'Super Admin' && user.role !== 'Admin' && adminRoutes.some(route => location.pathname.startsWith(route))) ||
          ((user.role !== 'Superviseur' && user.role !== 'Quality Control') && supervisorRoutes.some(route => location.pathname.startsWith(route))) ||
          (user.role !== 'Téléopérateur' && taRoutes.some(route => location.pathname.startsWith(route)))
        ) {
          event.preventDefault();
          navigate(getDashboardPath(user.role), { replace: true });
        }
      }
    };

    // Ajouter un gestionnaire d'événement pour le bouton précédent
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [location, navigate, isAuthenticated, user, getDashboardPath]);

  // Fallback: ouvrir le lien externe Plateforme TA si rendu en <Button> sans <a>
  useEffect(() => {
    const TA_URL = 'http://mmprod.extranet.iext/SPSSMR/DimensionNet/Login/default.aspx?ReturnUrl=/SPSSMR/DimensionNet/default2.aspx?hash=111153765905&StopWinLogin=1';
    if (!isAuthenticated || !user || user.role !== 'Téléopérateur') return;

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // Bouton principal avec title/label "Plateforme TA" (rendu sans <a>)
      const btn = target.closest('button[title="Plateforme TA"], button[aria-label="Plateforme TA"]');
      if (btn) {
        e.preventDefault();
        e.stopPropagation();
        try {
          window.open(TA_URL, '_blank', 'noopener,noreferrer');
        } catch {}
      }
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [isAuthenticated, user]);

  // Intercepter les erreurs de navigation
  useEffect(() => {
    // Si la page n'existe pas ou si l'URL est mal formée
    const isValidRoute = () => {
      // Liste des routes valides de base
      const validBaseRoutes = [
        '/',
        '/login',
        '/forgot-password',
        '/contact-admin',
        '/admin',
        '/admin/dashboard', 
        '/admin/user-management',
        '/admin/roles',
        '/admin/permissions', 
        '/admin/settings',
        '/supervisor',
        '/supervisor/dashboard',
        '/supervisor/requests',
        '/supervisor/ta',
        '/qc',
        '/qc/dashboard',
        '/rp',
        '/rp/dashboard',
        '/ta',
        '/ta/dashboard',
        '/user/dashboard',
        '/messages',
        '/notifications',
        '/calendar',
        '/tasks',
        '/documents',
        '/reports',
        '/projects',
        '/projects/new',
        '/settings',
        '/help',
        '/user/profile',
        '/profile',
        '/unauthorized',
      ];

      // Vérifier si le chemin actuel correspond à une route valide
      const currentPath = location.pathname;
      return validBaseRoutes.some(route => 
        currentPath === route || 
        (currentPath.startsWith(route + '/') && route !== '/')
      );
    };

    // Rediriger vers la page 404 si la route n'est pas valide
    if (!isValidRoute() && location.pathname !== '/404') {
      navigate('/404', { replace: true });
    }
  }, [location, navigate]);

  // S'assurer que la barre de navigation reste visible après navigation (ex: clic sur "Messages")
  useEffect(() => {
    try {
      const header = document.querySelector('header');
      const nav = header?.querySelector('nav') as HTMLElement | null;
      if (header) header.classList.add('sticky');
      if (nav) {
        // Réinitialiser le scroll horizontal pour éviter l'impression de disparition
        nav.scrollLeft = 0;
      }
    } catch {}
  }, [location.pathname]);

  // Auto-refresh global de l'interface (tous rôles)
  useEffect(() => {
    try {
      const enabledFlag = localStorage.getItem('auto_refresh_enabled');
      // Par défaut: désactivé. N'activer que si explicitement '1'.
      if (enabledFlag !== '1') return;

      let intervalMs = 120000; // 2 minutes par défaut
      const raw = localStorage.getItem('auto_refresh_ms');
      if (raw) {
        const v = parseInt(raw, 10);
        if (!Number.isNaN(v) && v >= 30000) intervalMs = v; // min 30s
      }

      const timer = window.setInterval(() => {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        // éviter de recharger pendant une saisie utilisateur
        if (tag === 'input' || tag === 'textarea') return;
        try { window.location.reload(); } catch {}
      }, intervalMs);

      return () => window.clearInterval(timer);
    } catch {
      // fallback silencieux
    }
  }, []);

  // Forcer l'ancrage du header en haut et compenser avec un padding du main
  useEffect(() => {
    const applyFixedHeader = () => {
      const header = document.querySelector('header') as HTMLElement | null;
      const main = document.querySelector('#main-content') as HTMLElement | null;
      if (!header || !main) return;
      // Fixer le header et compenser le contenu
      header.style.position = 'fixed';
      header.style.top = '0';
      header.style.left = '0';
      header.style.right = '0';
      const h = header.offsetHeight || 56;
      main.style.paddingTop = `${h + 8}px`;
    };
    applyFixedHeader();
    window.addEventListener('resize', applyFixedHeader);
    return () => window.removeEventListener('resize', applyFixedHeader);
  }, [location.pathname]);

  // Ajouter un bouton d'aide "?" dans la barre de navigation avec un guide simple et intuitif
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const allowed = ['Super Admin','Admin','Superviseur','Téléopérateur'];
    if (!allowed.includes(user.role as any)) return;

    const header = document.querySelector('header');
    const nav = header?.querySelector('nav');
    if (!nav) return;

    // Éviter les doublons
    if (document.getElementById('nav-help-button')) return;

    const btn = document.createElement('button');
    btn.id = 'nav-help-button';
    btn.type = 'button';
    btn.title = 'Aide';
    btn.setAttribute('aria-label', 'Aide');
    btn.className = [
      'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium',
      'ring-offset-background focus-visible:outline-none',
      'focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2',
      'h-9 rounded-full px-3 text-[15px] sm:text-base transition-colors duration-200',
      'text-white/90 hover:bg-white/10 hover:text-white'
    ].join(' ');
    btn.innerHTML = '<span class="text-lg leading-none">?</span>';

    const openHelp = () => {
      // Fermer s'il existe déjà
      const existing = document.getElementById('help-overlay');
      if (existing) existing.remove();

      const overlay = document.createElement('div');
      overlay.id = 'help-overlay';
      overlay.className = 'fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4';

      const panel = document.createElement('div');
      panel.className = 'bg-background text-foreground rounded-xl w-full max-w-3xl max-h-[85vh] overflow-auto shadow-lg';

      const closeBtn = `<button id="help-close" class="absolute top-3 right-3 inline-flex items-center justify-center rounded-md h-8 w-8 hover:bg-muted" aria-label="Fermer">✕</button>`;

      const role = user.role as string;
      let blocks = '';
      if (role === 'Super Admin' || role === 'Admin') {
        blocks = `
          <h2 class="text-2xl font-semibold mb-2">Guide rapide — Administrateur</h2>
          <p class="text-muted-foreground mb-4">Mode d'emploi simple pour gérer l'espace.</p>
          <ul class="list-disc pl-5 space-y-2 text-sm">
            <li><strong>Messages</strong>: créer, éditer et supprimer. Clic droit sur une bulle pour options, bouton en-tête pour supprimer la conversation.</li>
            <li><strong>Tâches</strong>: créer et assigner via "Nouvelle tâche"; filtrer par statut/priorité; ouvrir une tâche pour changer le statut.</li>
            <li><strong>Administration</strong>: gérer utilisateurs, rôles et permissions.</li>
            <li><strong>Demandes de tâches</strong> (Master): valider ou rejeter les demandes de création depuis l'onglet dédié.</li>
            <li><strong>Profil</strong>: changer mot de passe et infos de compte.</li>
          </ul>`;
      } else if (role === 'Superviseur') {
        blocks = `
          <h2 class="text-2xl font-semibold mb-2">Guide rapide — Superviseur</h2>
          <p class="text-muted-foreground mb-4">Affectez vos TA et suivez leurs tâches.</p>
          <ul class="list-disc pl-5 space-y-2 text-sm">
            <li><strong>TA</strong>: assignez/retirez des téléopérateurs à votre équipe.</li>
            <li><strong>Demandes</strong>: demandez la création d'un compte TA ou d'une tâche pour validation admin.</li>
            <li><strong>Tâches</strong>: voyez et suivez les tâches assignées à votre équipe.</li>
            <li><strong>Notifications</strong>: lisez vos notifications (nouveaux messages et actions importantes).</li>
          </ul>`;
      } else {
        // Téléopérateur
        blocks = `
          <h2 class="text-2xl font-semibold mb-2">Guide rapide — Téléopérateur</h2>
          <p class="text-muted-foreground mb-4">Accédez rapidement à vos outils.</p>
          <ul class="list-disc pl-5 space-y-2 text-sm">
            <li><strong>Plateforme TA</strong>: bouton dédié pour ouvrir la plateforme externe.</li>
            <li><strong>Notifications</strong>: consultez vos notifications.</li>
            <li><strong>Tâches</strong>: suivez vos tâches assignées et leur statut.</li>
            <li><strong>Profil</strong>: mettez à jour votre mot de passe.</li>
          </ul>`;
      }

      panel.innerHTML = `
        <div class="relative p-6">
          ${closeBtn}
          ${blocks}
          <div class="mt-6">
            <h3 class="text-lg font-medium mb-2">Astuces rapides</h3>
            <div class="grid sm:grid-cols-2 gap-3 text-sm">
              <div class="rounded-lg border p-3"><strong>Recherche</strong><br/>Utilisez les barres de recherche pour filtrer rapidement.</div>
              <div class="rounded-lg border p-3"><strong>Raccourcis</strong><br/>Entrée pour envoyer (messagerie), clic sur statut pour basculer.</div>
            </div>
          </div>
        </div>`;

      overlay.appendChild(panel);
      document.body.appendChild(overlay);

      const cleanup = () => overlay.remove();
      overlay.addEventListener('click', (e) => { if (e.target === overlay) cleanup(); });
      overlay.querySelector('#help-close')?.addEventListener('click', cleanup);
      const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') cleanup(); };
      document.addEventListener('keydown', onEsc, { once: true });
    };

    btn.addEventListener('click', openHelp);
    nav.appendChild(btn);

    return () => {
      btn.removeEventListener('click', openHelp);
      btn.remove();
    };
  }, [isAuthenticated, user, location.pathname]);

  return null; // Ce composant ne rend rien, il gère seulement la navigation
};

export default NavigationHandler;
