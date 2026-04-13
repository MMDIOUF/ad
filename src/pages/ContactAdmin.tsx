import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, CheckCircle2 } from 'lucide-react';
import { InstitutionalPageShell } from '@/components/institutional';

export default function ContactAdmin() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await new Promise((res) => setTimeout(res, 800));
      setSent(true);
      setFullName('');
      setEmail('');
      setMessage('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <InstitutionalPageShell kicker="Assistance et demandes d'habilitation" size="wide">
      <div className="space-y-6">
        <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <MessageSquare className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Contacter l&apos;administration</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Pour toute demande de compte, de badge ou de réinitialisation, adressez un message structuré à
              l&apos;équipe en charge du système.
            </p>
          </div>
        </div>

        {sent ? (
          <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-4 text-sm text-foreground">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <p>
              Votre message a bien été enregistré. Un agent habilité vous répondra dans les meilleurs délais ouvrables.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="fullName">
                  Nom et prénom
                </label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="email">
                  Courriel
                </label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="message">
                Objet et détail de la demande
              </label>
              <Textarea
                id="message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                placeholder="Ex. : demande d'activation du badge QR, problème de connexion, changement de service…"
              />
            </div>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => navigate('/login')}>
                Retour à la connexion
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Transmission…' : 'Transmettre la demande'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </InstitutionalPageShell>
  );
}
