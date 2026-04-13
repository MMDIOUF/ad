import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import authService from '@/services/api/authService';
import { InstitutionalPageShell } from '@/components/institutional';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus('idle');
    setMessage('');

    try {
      if (import.meta.env.DEV) {
        await new Promise((res) => setTimeout(res, 600));
      } else {
        await authService.forgotPassword(email);
      }
      setStatus('success');
      setMessage(
        'Si une adresse correspond à un compte autorisé, un lien de réinitialisation vient de vous être adressé.'
      );
    } catch (err) {
      setStatus('error');
      setMessage('Le service est momentanément indisponible. Veuillez réessayer ultérieurement.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <InstitutionalPageShell kicker="Réinitialisation du code d'accès">
      <div className="space-y-6 text-center sm:text-left">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 sm:mx-0">
          <Mail className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">Mot de passe oublié</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Saisissez l&apos;adresse électronique associée à votre dossier. Un courriel sécurisé vous sera transmis si
            l&apos;adresse est reconnue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {status === 'success' && (
            <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-foreground">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span>{message}</span>
            </div>
          )}
          {status === 'error' && (
            <div className="flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <div className="space-y-2 text-left">
            <label className="text-sm font-medium text-foreground" htmlFor="email">
              Adresse électronique professionnelle
            </label>
            <Input
              id="email"
              type="email"
              placeholder="prenom.nom@justice.sn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-11"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => navigate('/login')}>
              Retour à la connexion
            </Button>
            <Button type="submit" className="w-full sm:w-auto" disabled={isLoading}>
              {isLoading ? 'Envoi en cours…' : 'Envoyer le lien'}
            </Button>
          </div>
        </form>
      </div>
    </InstitutionalPageShell>
  );
}
