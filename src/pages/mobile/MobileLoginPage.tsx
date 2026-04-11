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
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 flex flex-col">
      {/* Logo & Title */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6 shadow-2xl">
          <span className="text-white font-bold text-3xl">TA</span>
        </div>
        
        <h1 className="text-3xl font-bold text-white mb-2">Admin TA</h1>
        <p className="text-blue-100 text-center mb-8">Connectez-vous pour continuer</p>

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
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-base font-medium"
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
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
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
                <p className="text-blue-200 text-xs">Scanner depuis l'app mobile</p>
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
        <button className="mt-6 flex items-center gap-2 text-blue-200 hover:text-white transition-colors">
          <HelpCircle className="w-4 h-4" />
          <span className="text-sm">Aide à la connexion</span>
        </button>
      </div>

      {/* Footer */}
      <div className="p-6 text-center">
        <p className="text-blue-200 text-xs">
          © 2024 Admin TA - Tous droits réservés
        </p>
      </div>
    </div>
  );
};

export default MobileLoginPage;
