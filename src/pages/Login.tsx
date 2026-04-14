import { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { InstitutionalRibbon, ScalesMark } from '@/components/institutional';

const FaceLogin = lazy(async () => {
  const module = await import('@/components/auth/FaceLogin');
  return { default: module.FaceLogin };
});

const QrLogin = lazy(async () => {
  const module = await import('@/components/auth/QrLogin');
  return { default: module.QrLogin };
});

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
      const success = await login({
        identifier,
        password,
        rememberMe,
      });
      if (!success) {
        setError('Identifiant ou mot de passe incorrect');
      }
    } catch (err) {
      setError('Une erreur est survenue lors de la connexion');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(40_22%_97%)] flex items-center justify-center p-4 sm:p-6 selection:bg-primary/15">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Cpath d='M0 50h100M50 0v100' fill='none' stroke='%23000' stroke-width='0.4'/%3E%3C/svg%3E")`,
          }}
        />
        <div className="absolute top-[-20%] right-[-15%] h-[50%] w-[60%] rounded-full bg-primary/[0.07] blur-[100px]" />
        <div className="absolute bottom-[-15%] left-[-10%] h-[40%] w-[55%] rounded-full bg-[hsl(48_80%_90%)]/50 blur-[90px]" />
      </div>

      <div className="relative w-full max-w-[1100px] overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_24px_48px_-12px_hsl(215_40%_8%/0.12)] sm:rounded-3xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-span-2">
          <InstitutionalRibbon />
        </div>
        <div className="flex flex-col justify-between border-b border-border bg-card p-6 sm:p-8 md:p-10 lg:row-start-2 lg:border-b-0 lg:border-r lg:p-12">
          <div>
            <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-start sm:justify-between">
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
                <div className="mt-3 h-px w-20 bg-gradient-to-r from-[hsl(152_100%_26%)] via-[hsl(48_97%_54%)] to-[hsl(356_80%_50%)]" />
              </div>
              <ScalesMark className="hidden h-14 w-14 shrink-0 text-primary opacity-90 sm:block" />
            </div>

            <div className="mb-8 space-y-2 sm:mb-10">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                Authentification au service de pointage
              </h1>
              <p className="text-sm text-muted-foreground md:text-base leading-relaxed">
                Veuillez vous identifier à l&apos;aide de votre matricule ou code agent et de votre code d&apos;accès.
                Les connexions sont enregistrées à des fins de traçabilité.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="identifier" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Identifiant
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary" />
                    <Input
                      id="identifier"
                      placeholder="Ex. matricule ou code agent"
                      className="h-12 rounded-lg border border-input bg-background pl-10 text-base shadow-sm transition-colors focus-visible:border-primary focus-visible:ring-primary/20"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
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
                    <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      className="h-12 rounded-lg border border-input bg-background pl-10 text-base shadow-sm transition-colors focus-visible:border-primary focus-visible:ring-primary/20"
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
                <label htmlFor="remember-me" className="cursor-pointer text-sm text-muted-foreground">
                  Rester connecté sur cet appareil (poste de confiance)
                </label>
              </div>

              <Button
                type="submit"
                className="h-12 w-full rounded-lg text-base font-semibold shadow-md"
                disabled={isLoading}
              >
                {isLoading ? 'Connexion…' : 'Se connecter'}
              </Button>
            </form>
          </div>

          <p className="mt-10 text-center text-[11px] text-muted-foreground sm:mt-12">
            Données traitées conformément aux obligations de service public. &copy; {new Date().getFullYear()}
          </p>
        </div>

        <div className="relative flex flex-col items-center justify-center overflow-hidden bg-muted/40 p-6 sm:p-8 md:p-10 lg:row-start-2 lg:p-12">
          <div className="absolute inset-0 opacity-[0.07] pointer-events-none">
            <div className="absolute right-[-20%] top-[15%] h-48 w-48 rounded-full border-[24px] border-primary" />
            <div className="absolute bottom-[10%] left-[-15%] h-40 w-40 rounded-full border-[20px] border-[hsl(43_72%_45%)]" />
          </div>

          <div className="relative z-10 w-full max-w-sm space-y-8">
            <div className="space-y-2 text-center">
              <h2 className="text-lg font-bold text-foreground sm:text-xl">
                Connexion sans saisie clavier
              </h2>
              <p className="text-sm text-muted-foreground">
                Badge QR ou reconnaissance faciale (Face ID), selon votre habilitation.
              </p>
            </div>

            <div className="space-y-6">
              <div className="overflow-hidden rounded-2xl border border-border bg-card p-1 shadow-sm">
                <Suspense fallback={<div className="px-4 py-6 text-center text-xs text-muted-foreground">Chargement du scanner QR...</div>}>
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

              <Suspense fallback={<div className="rounded-2xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">Chargement de Face ID...</div>}>
                <FaceLogin />
              </Suspense>
            </div>

            <div className="border-t border-border pt-6">
              <p className="text-center text-xs text-muted-foreground">
                Pas encore de badge ou Face ID ?{' '}
                <Link to="/contact-admin" className="font-medium text-primary hover:underline">
                  Contactez votre administrateur
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
