import { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { InstitutionalRibbon, ScalesMark } from '@/components/institutional';
import { motion, AnimatePresence } from 'framer-motion';

const FaceLogin = lazy(async () => {
  const module = await import('@/components/auth/FaceLogin');
  return { default: module.FaceLogin };
});

const QrLogin = lazy(async () => {
  const module = await import('@/components/auth/QrLogin');
  return { default: module.QrLogin };
});

// ─── Variants Framer Motion ────────────────────────────────────────────────
const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
  },
};

const panelVariants = {
  hidden: { opacity: 0, x: 28 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1], delay: 0.18 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.97, y: 16 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.56, ease: [0.22, 1, 0.36, 1] },
  },
};

// ─── Background animé SVG + blobs ─────────────────────────────────────────
const AnimatedBackground = () => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
    {/* Grille de fond */}
    <div
      className="absolute inset-0 opacity-[0.032]"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Cpath d='M0 50h100M50 0v100' fill='none' stroke='%23000' stroke-width='0.4'/%3E%3C/svg%3E")`,
      }}
    />

    {/* Blob vert — haut droite */}
    <motion.div
      className="absolute top-[-22%] right-[-18%] h-[55%] w-[65%] rounded-full bg-primary/[0.08] blur-[110px]"
      animate={{
        scale: [1, 1.07, 1],
        opacity: [0.08, 0.12, 0.08],
        x: [0, 12, 0],
        y: [0, -8, 0],
      }}
      transition={{ duration: 9, ease: 'easeInOut', repeat: Infinity }}
    />

    {/* Blob doré — bas gauche */}
    <motion.div
      className="absolute bottom-[-18%] left-[-12%] h-[44%] w-[58%] rounded-full bg-[hsl(48_80%_90%)]/60 blur-[95px]"
      animate={{
        scale: [1, 1.05, 1],
        opacity: [0.6, 0.85, 0.6],
        x: [0, -10, 0],
        y: [0, 10, 0],
      }}
      transition={{ duration: 11, ease: 'easeInOut', repeat: Infinity, delay: 2 }}
    />

    {/* SVG morphing décoratif — centre */}
    <svg
      className="absolute inset-0 h-full w-full opacity-[0.025]"
      viewBox="0 0 800 600"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <motion.path
        fill="none"
        stroke="hsl(152 100% 26%)"
        strokeWidth="1.5"
        animate={{
          d: [
            'M400,100 C500,80 600,200 580,300 C560,400 450,480 350,460 C250,440 170,360 180,260 C190,160 300,120 400,100 Z',
            'M400,90 C520,70 620,190 600,310 C580,430 460,500 340,475 C220,450 155,355 165,245 C175,135 280,110 400,90 Z',
            'M400,100 C500,80 600,200 580,300 C560,400 450,480 350,460 C250,440 170,360 180,260 C190,160 300,120 400,100 Z',
          ],
        }}
        transition={{ duration: 14, ease: 'easeInOut', repeat: Infinity }}
      />
    </svg>
  </div>
);

// ─── Ruban tricolore pulsant ──────────────────────────────────────────────
const PulsatingRibbon = () => (
  <div className="relative lg:col-span-2 overflow-hidden" role="presentation" aria-hidden>
    <div className="flex h-1.5 w-full">
      <motion.div
        className="min-w-0 flex-[1.15] bg-[hsl(152_100%_26%)]"
        animate={{ opacity: [1, 0.75, 1] }}
        transition={{ duration: 3.2, ease: 'easeInOut', repeat: Infinity, delay: 0 }}
      />
      <motion.div
        className="w-10 shrink-0 bg-[hsl(48_97%_54%)] sm:w-14"
        animate={{ opacity: [1, 0.65, 1] }}
        transition={{ duration: 3.2, ease: 'easeInOut', repeat: Infinity, delay: 0.4 }}
      />
      <motion.div
        className="min-w-0 flex-1 bg-[hsl(356_80%_50%)]"
        animate={{ opacity: [1, 0.75, 1] }}
        transition={{ duration: 3.2, ease: 'easeInOut', repeat: Infinity, delay: 0.8 }}
      />
    </div>
    {/* Reflet lumineux */}
    <motion.div
      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
      animate={{ x: ['-100%', '200%'] }}
      transition={{ duration: 3.8, ease: 'easeInOut', repeat: Infinity, repeatDelay: 5 }}
    />
  </div>
);

// ─── Composant principal Login ─────────────────────────────────────────────
const Login = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const success = await login({ identifier, password, rememberMe });
      if (!success) {
        setError('Identifiant ou mot de passe incorrect');
      }
    } catch {
      setError('Une erreur est survenue lors de la connexion');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(40_22%_97%)] flex items-center justify-center p-4 sm:p-6 selection:bg-primary/15">
      <AnimatedBackground />

      <motion.div
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        className="relative w-full max-w-[1100px] overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_24px_64px_-12px_hsl(215_40%_8%/0.14)] sm:rounded-3xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] lg:grid-rows-[auto_1fr]"
      >
        {/* Ruban tricolore pulsant */}
        <PulsatingRibbon />

        {/* ── Panneau gauche — formulaire ─────────────────────────────── */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col justify-between border-b border-border bg-card p-6 sm:p-8 md:p-10 lg:row-start-2 lg:border-b-0 lg:border-r lg:p-12"
        >
          <div>
            {/* En-tête institutionnel */}
            <motion.div
              variants={itemVariants}
              className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  République du Sénégal
                </p>
                <p className="text-sm font-bold text-foreground sm:text-base">
                  Ministère de la Justice
                </p>
                <p className="text-xs text-muted-foreground">
                  Direction des systèmes d&apos;information — espace sécurisé
                </p>
                <motion.div
                  className="mt-3 h-px w-20 bg-gradient-to-r from-[hsl(152_100%_26%)] via-[hsl(48_97%_54%)] to-[hsl(356_80%_50%)]"
                  initial={{ scaleX: 0, originX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <motion.div
                initial={{ opacity: 0, rotate: -8, scale: 0.85 }}
                animate={{ opacity: 0.9, rotate: 0, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <ScalesMark className="hidden h-14 w-14 shrink-0 text-primary sm:block" />
              </motion.div>
            </motion.div>

            {/* Titre */}
            <motion.div variants={itemVariants} className="mb-8 space-y-2 sm:mb-10">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                Authentification au service de pointage
              </h1>
              <p className="text-sm text-muted-foreground md:text-base leading-relaxed">
                Veuillez vous identifier à l&apos;aide de votre matricule ou code agent et de votre
                code d&apos;accès. Les connexions sont enregistrées à des fins de traçabilité.
              </p>
            </motion.div>

            {/* Formulaire */}
            <motion.form variants={itemVariants} onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive overflow-hidden"
                  >
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <p>{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="identifier"
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Identifiant
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                    <Input
                      id="identifier"
                      placeholder="Ex. matricule ou code agent"
                      className="h-12 rounded-lg border border-input bg-background pl-10 text-base shadow-sm transition-all focus-visible:border-primary focus-visible:ring-primary/20 focus-visible:shadow-[0_0_0_3px_hsl(152_100%_26%/0.08)]"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      Code d&apos;accès
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      className="h-12 rounded-lg border border-input bg-background pl-10 text-base shadow-sm transition-all focus-visible:border-primary focus-visible:ring-primary/20 focus-visible:shadow-[0_0_0_3px_hsl(152_100%_26%/0.08)]"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label
                  htmlFor="remember-me"
                  className="cursor-pointer text-sm text-muted-foreground"
                >
                  Rester connecté sur cet appareil (poste de confiance)
                </label>
              </div>

              <motion.div whileTap={{ scale: 0.985 }} whileHover={{ scale: 1.01 }}>
                <Button
                  type="submit"
                  className="h-12 w-full rounded-lg text-base font-semibold shadow-md transition-shadow hover:shadow-[0_8px_24px_hsl(152_100%_26%/0.28)]"
                  disabled={isLoading}
                >
                  <AnimatePresence mode="wait">
                    {isLoading ? (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Connexion…
                      </motion.span>
                    ) : (
                      <motion.span
                        key="idle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                        Se connecter
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Button>
              </motion.div>
            </motion.form>
          </div>

          <motion.p
            variants={itemVariants}
            className="mt-10 text-center text-[11px] text-muted-foreground sm:mt-12"
          >
            Données traitées conformément aux obligations de service public. &copy;{' '}
            {new Date().getFullYear()}
          </motion.p>
        </motion.div>

        {/* ── Panneau droit — connexion alternative ───────────────────── */}
        <motion.div
          variants={panelVariants}
          initial="hidden"
          animate="visible"
          className="relative flex flex-col items-center justify-center overflow-hidden bg-muted/40 p-6 sm:p-8 md:p-10 lg:row-start-2 lg:p-12"
        >
          {/* Cercles décoratifs animés */}
          <motion.div
            className="absolute right-[-20%] top-[15%] h-48 w-48 rounded-full border-[24px] border-primary opacity-[0.07]"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 35, ease: 'linear', repeat: Infinity }}
          />
          <motion.div
            className="absolute bottom-[10%] left-[-15%] h-40 w-40 rounded-full border-[20px] border-[hsl(43_72%_45%)] opacity-[0.07]"
            animate={{ rotate: [360, 0] }}
            transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
          />

          <div className="relative z-10 w-full max-w-sm space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-2 text-center"
            >
              <h2 className="text-lg font-bold text-foreground sm:text-xl">
                Connexion sans saisie clavier
              </h2>
              <p className="text-sm text-muted-foreground">
                Badge QR ou reconnaissance faciale (Face ID), selon votre habilitation.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.42, duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              <div className="overflow-hidden rounded-2xl border border-border bg-card p-1 shadow-sm transition-shadow hover:shadow-md">
                <Suspense
                  fallback={
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                      Chargement du scanner QR…
                    </div>
                  }
                >
                  <QrLogin autoStart={false} />
                </Suspense>
              </div>

              <div className="flex items-center gap-4 px-2">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  ou
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Suspense
                fallback={
                  <div className="rounded-2xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
                    Chargement de Face ID…
                  </div>
                }
              >
                <FaceLogin />
              </Suspense>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.58 }}
              className="border-t border-border pt-6"
            >
              <p className="text-center text-xs text-muted-foreground">
                Pas encore de badge ou Face ID ?{' '}
                <Link
                  to="/contact-admin"
                  className="font-medium text-primary hover:underline"
                >
                  Contactez votre administrateur
                </Link>
              </p>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Login;
