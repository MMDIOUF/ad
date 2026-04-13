import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Lock, 
  Eye, 
  EyeOff, 
  QrCode,
  HelpCircle,
  ArrowRight,
  Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const MobileLoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      await login({ identifier: userId, password });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-emerald-900 via-primary to-emerald-950">
      {/* Logo & Title */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6 shadow-2xl">
          <span className="text-primary-foreground font-bold text-3xl">MJ</span>
        </div>
        
        <h1 className="text-3xl font-bold text-primary-foreground mb-2">Pointage MJ</h1>
        <p className="text-primary-foreground/85 text-center mb-8">Authentification au service de pointage</p>

        {/* Login Form */}
        <Card className="w-full max-w-sm border-0 shadow-2xl">
          <CardContent className="pt-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Input
                  type="text"
                  placeholder="ID Utilisateur"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="h-12 bg-gray-50 border-gray-200"
                  required
                />
              </div>
              
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 bg-gray-50 border-gray-200 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {error && (
                <div className="text-red-500 text-sm text-center bg-red-50 p-2 rounded-lg">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 text-base font-medium"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    Se connecter
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-4 flex flex-col gap-2">
              <button 
                onClick={() => navigate('/forgot-password')}
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Mot de passe oublié ?
              </button>
            </div>
          </CardContent>
        </Card>

        {/* QR Code Option */}
        <Card className="w-full max-w-sm mt-4 border-0 shadow-lg bg-white/10 backdrop-blur-sm">
          <CardContent className="pt-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <QrCode className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <p className="text-white font-medium text-sm">Connexion QR Code</p>
                <p className="text-primary-foreground/75 text-xs">Scanner depuis l&apos;app mobile</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-white hover:bg-white/20"
              onClick={() => navigate('/qr-login')}
            >
              Utiliser
            </Button>
          </CardContent>
        </Card>

        {/* Help */}
        <button className="mt-6 flex items-center gap-2 text-primary-foreground/80 hover:text-primary-foreground transition-colors">
          <HelpCircle className="w-4 h-4" />
          <span className="text-sm">Aide à la connexion</span>
        </button>
      </div>

      {/* Footer */}
      <div className="p-6 text-center">
        <p className="text-primary-foreground/70 text-xs">
          Service de pointage — traitement confidentiel des données
        </p>
      </div>
    </div>
  );
};

export default MobileLoginPage;
