import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { LogIn, LogOut, UserCheck } from "lucide-react";

// Liste des utilisateurs disponibles pour les tests
const testUsers = [
  // Admins
  { id: '1', name: 'Arnaud Moisan (AMN)', role: 'admin', password: 'admin1' },
  { id: '2', name: 'Désirée Tiemtore (DTE)', role: 'admin', password: 'admin2' },
  { id: '3', name: 'Georgette Angela Diouf (GDF)', role: 'admin', password: 'admin3' },
  { id: '4', name: 'Ndeye Fatou Cissé (NCE)', role: 'admin', password: 'admin4' },
  
  // TAs
  { id: '5', name: 'Diouma Ndiaye (DNE)', role: 'ta', password: 'ta1' },
  { id: '6', name: 'Fatou Dème (FDE)', role: 'ta', password: 'ta2' },
  { id: '7', name: 'Oumar Kande (OKE)', role: 'ta', password: 'ta3' },
  { id: '8', name: 'Abdoulaye Badji (ABI)', role: 'ta', password: 'ta4' },
];

interface TestAuthPanelProps {
  onClose?: () => void;
}

export function TestAuthPanel({ onClose }: TestAuthPanelProps) {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loggedInUser, setLoggedInUser] = useState<any>(null);
  const [error, setError] = useState("");
  
  // Tentative de connexion
  const handleLogin = () => {
    const user = testUsers.find(u => u.id === userId && u.password === password);
    
    if (user) {
      setLoggedInUser(user);
      setError("");
      
      // Enregistrer la connexion si la fonction est disponible
      if (typeof window !== 'undefined' && (window as any).recordLoginActivity) {
        (window as any).recordLoginActivity(
          user.id,
          user.name,
          user.role
        );
      }
      
      // Message de succès
      alert(`Connexion réussie en tant que ${user.name}`);
    } else {
      setError("Identifiant ou mot de passe incorrect");
    }
  };
  
  // Déconnexion
  const handleLogout = () => {
    if (loggedInUser) {
      // Enregistrer la déconnexion si la fonction est disponible
      if (typeof window !== 'undefined' && (window as any).recordLogoutActivity) {
        (window as any).recordLogoutActivity(
          loggedInUser.id,
          loggedInUser.name,
          loggedInUser.role
        );
      }
      
      setLoggedInUser(null);
      setUserId("");
      setPassword("");
      
      // Message de succès
      alert(`Déconnexion réussie`);
    }
  };
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Test d'authentification</CardTitle>
        <CardDescription>
          Utilisez cette interface pour tester la connexion et la déconnexion avec différents comptes
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {loggedInUser ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md">
              <UserCheck className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Connecté en tant que:</p>
                <p>{loggedInUser.name} ({loggedInUser.role})</p>
              </div>
            </div>
            
            <div className="text-sm text-gray-600">
              <p>ID: {loggedInUser.id}</p>
              <p>Le journal des connexions/déconnexions est automatiquement mis à jour</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Identifiant utilisateur:
              </label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              >
                <option value="">Sélectionnez un utilisateur</option>
                {testUsers.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.role})
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">
                Mot de passe:
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mot de passe"
              />
              <p className="text-xs text-gray-500 mt-1">
                Pour les tests: admins = admin1, admin2... | TAs = ta1, ta2...
              </p>
            </div>
            
            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                {error}
              </div>
            )}
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between">
        {loggedInUser ? (
          <>
            <Button variant="outline" onClick={onClose}>
              Fermer
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button 
              onClick={handleLogin} 
              disabled={!userId || !password}
            >
              <LogIn className="mr-2 h-4 w-4" />
              Connexion
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}

export default TestAuthPanel;
