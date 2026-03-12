import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, CheckCircle2 } from 'lucide-react';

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
      // Simulation d'envoi en dev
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950 p-4">
      <Card className="w-full max-w-sm md:max-w-md bg-white rounded-2xl shadow-2xl">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
            <MessageSquare className="h-6 w-6 text-blue-600" />
          </div>
          <CardTitle className="text-2xl font-bold">Contacter l'administrateur</CardTitle>
          <CardDescription className="text-gray-500">
            Envoyez une demande à l'administrateur pour créer un compte ou résoudre un problème
          </CardDescription>
        </CardHeader>

        {sent ? (
          <CardContent className="space-y-4 text-center">
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded inline-flex items-center">
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Votre message a été envoyé. L'administrateur vous répondra prochainement.
            </div>
          </CardContent>
        ) : (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="fullName">Nom complet</label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="email">Email</label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="message">Message</label>
                <Textarea id="message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3 md:flex-row md:justify-end">
              <Button type="button" variant="outline" onClick={() => navigate('/login')}>Retour à la connexion</Button>
              <Button type="submit" disabled={isLoading}>{isLoading ? 'Envoi...' : 'Envoyer'}</Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}
