import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, User, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { FaceLogin } from '@/components/auth/FaceLogin';
import { QrLogin } from '@/components/auth/QrLogin';

const Login = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  // Rediriger si déjà connecté
  useEffect(() => {
    if (isAuthenticated && user) {
      const role = (user.role || '').toLowerCase();
      const redirectPath =
        role.includes('admin') || role.includes('super') ? '/admin/dashboard'
        : role.includes('sup') ? '/supervisor/dashboard'
        : role.includes('qc')  ? '/qc/dashboard'
        : role.includes('rp')  ? '/rp/dashboard'
        : '/ta/dashboard';
      
      navigate(redirectPath, { replace: true });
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
        rememberMe 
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
    <div className="min-h-screen bg-[#f8faff] flex items-center justify-center p-6 selection:bg-blue-500/20">
      {/* Fond Apple-like avec soft gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-[50%] h-[50%] bg-[#e0e7ff] rounded-full blur-[120px] opacity-60" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] bg-[#fef2f2] rounded-full blur-[120px] opacity-60" />
        <div className="absolute top-[40%] right-[15%] w-[30%] h-[30%] bg-[#f0f9ff] rounded-full blur-[100px] opacity-40" />
      </div>

      <div className="relative w-full max-w-[1100px] grid lg:grid-cols-2 bg-white/60 backdrop-blur-3xl rounded-[2.5rem] border border-white/40 shadow-[0_32px_64px_-16px_rgba(0,40,120,0.12)] overflow-hidden">
        
        {/* Section Gauche : Connexion Classique (Light Glass) */}
        <div className="p-8 md:p-12 lg:p-16 flex flex-col justify-between border-r border-slate-100 bg-white/40">
          <div>
            <div className="mb-12">
              <img src="/image.png" alt="Ipsos" className="h-12 md:h-14 w-auto object-contain" />
            </div>
            
            <div className="space-y-2 mb-10">
              <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
                Authentification <span className="text-blue-600">.</span>
              </h1>
              <p className="text-slate-500 text-sm md:text-base font-medium">
                Accès sécurisé à votre portail professionnel ADMINTA.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-rose-50 border border-rose-100 text-rose-600 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm animate-in fade-in slide-in-from-top-2">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-[0.2em] font-black text-slate-400 ml-1">
                    Identifiant Unique
                  </label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                    <Input
                      id="identifier"
                      placeholder="Ex: SUP001, QC003..."
                      className="w-full bg-slate-50 border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 h-14 pl-12 rounded-2xl text-slate-900 placeholder:text-slate-300 transition-all shadow-sm"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between ml-1">
                    <label className="text-[11px] uppercase tracking-[0.2em] font-black text-slate-400">
                      Code d'accès
                    </label>
                    <Link to="/forgot-password" title="Récupérer mon mot de passe" className="text-[10px] uppercase font-black text-blue-600 hover:text-blue-500">
                      Perdu ?
                    </Link>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 h-14 pl-12 rounded-2xl text-slate-900 placeholder:text-slate-300 transition-all shadow-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 px-1">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="w-4 h-4 rounded-md border-slate-300 bg-white text-blue-600 focus:ring-offset-0 focus:ring-blue-500/50"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label htmlFor="remember-me" className="text-xs text-slate-500 font-bold cursor-pointer">
                  Rester connecté sur cet appareil
                </label>
              </div>

              <Button
                type="submit"
                className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-100 transition-all active:scale-[0.98] disabled:opacity-50"
                disabled={isLoading}
              >
                {isLoading ? 'Identification...' : 'Se connecter'}
              </Button>
            </form>
          </div>

          <p className="mt-12 text-[10px] text-slate-300 text-center uppercase tracking-widest font-black">
            Secured by Ipsos Tech &copy; 2026
          </p>
        </div>

        {/* Section Droite : Biométrie & QR (Light Glass) */}
        <div className="relative p-8 md:p-12 lg:p-16 bg-slate-50/50 flex flex-col justify-center items-center overflow-hidden">
          {/* Décoration d'arrière-plan */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-[20%] right-[-10%] w-[300px] h-[300px] border-[40px] border-blue-100 rounded-full blur-3xl" />
            <div className="absolute bottom-[20%] left-[-10%] w-[250px] h-[250px] border-[40px] border-indigo-100 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 w-full max-w-sm space-y-10">
            <div className="text-center space-y-3">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight italic">
                SANS CLAVIER <span className="text-blue-600">?</span>
              </h2>
              <p className="text-slate-500 text-sm font-bold">
                Utilisez votre badge ou votre visage pour une connexion instantanée.
              </p>
            </div>

            <div className="space-y-6">
              <div className="p-1.5 bg-white/80 rounded-[2rem] border border-white shadow-2xl shadow-slate-200/50 overflow-hidden">
                <QrLogin autoStart={false} />
              </div>
              
              <div className="flex items-center gap-4 px-2">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">OU</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="group">
                <FaceLogin />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <p className="text-[10px] leading-relaxed text-slate-400 text-center font-black px-4 italic">
                Pas encore de badge QR ou de Face ID ? <br />
                <Link to="/contact-admin" className="text-blue-600 hover:underline non-italic">
                  Apprenez à les configurer avec votre superviseur.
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
