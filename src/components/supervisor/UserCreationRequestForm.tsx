import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import mockUserRequestService, { UserCreationRequest } from "@/services/api/mockUserRequestService";

export default function UserCreationRequestForm({ onRequestCreated }: { onRequestCreated?: () => void }) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // État du formulaire
  const [formState, setFormState] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "Téléopérateur",
    department: "Opérations",
    position: "Téléopérateur"
  });
  
  // Mise à jour du formulaire
  const updateForm = (field: string, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
    
    // Si le prénom ou le nom change, mettre à jour l'email au format Ipsos
    if (field === "firstName" || field === "lastName") {
      const firstName = field === "firstName" ? value : formState.firstName;
      const lastName = field === "lastName" ? value : formState.lastName;
      
      if (firstName && lastName) {
        const email = `${firstName}.${lastName}@ipsos.com`;
        setFormState(prev => ({ ...prev, email }));
      }
    }
  };
  
  // Gérer la soumission du formulaire
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation des champs obligatoires
    if (!formState.firstName.trim() || !formState.lastName.trim() || !formState.role) {
      toast({
        title: "Champs manquants",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Créer la demande
      const requestData: Omit<UserCreationRequest, 'id' | 'status' | 'requestedAt'> = {
        firstName: formState.firstName,
        lastName: formState.lastName,
        email: formState.email || `${formState.firstName}.${formState.lastName}@ipsos.com`,
        role: formState.role,
        department: formState.department,
        position: formState.position,
        requestedBy: user?.id || "unknown",
      };
      
      const createdRequest = await mockUserRequestService.createRequest(requestData);
      
      toast({
        title: "Demande envoyée",
        description: "La demande de création d'utilisateur a été envoyée à l'administrateur pour approbation.",
      });
      
      // Réinitialiser le formulaire
      setFormState({
        firstName: "",
        lastName: "",
        email: "",
        role: "Téléopérateur",
        department: "Opérations",
        position: "Téléopérateur"
      });
      
      // Notifier le composant parent
      if (onRequestCreated) {
        onRequestCreated();
      }
    } catch (error) {
      console.error("Erreur lors de la création de la demande:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer la demande de création.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Demande de création d'utilisateur</CardTitle>
        <CardDescription>
          Remplissez ce formulaire pour demander la création d'un nouvel utilisateur.
          Un administrateur devra approuver cette demande.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">Prénom*</Label>
              <Input
                id="firstName"
                placeholder="Prénom"
                value={formState.firstName}
                onChange={(e) => updateForm("firstName", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Nom*</Label>
              <Input
                id="lastName"
                placeholder="Nom"
                value={formState.lastName}
                onChange={(e) => updateForm("lastName", e.target.value)}
                required
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="prenom.nom@ipsos.com"
              value={formState.email}
              onChange={(e) => updateForm("email", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Si laissé vide, l'email sera automatiquement généré au format Prenom.Nom@ipsos.com
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="role">Rôle*</Label>
            <Select
              value={formState.role}
              onValueChange={(value) => updateForm("role", value)}
            >
              <SelectTrigger id="role">
                <SelectValue placeholder="Sélectionner un rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Téléopérateur">Téléopérateur</SelectItem>
                <SelectItem value="Quality Control">Quality Control</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="department">Département</Label>
              <Select
                value={formState.department}
                onValueChange={(value) => updateForm("department", value)}
              >
                <SelectTrigger id="department">
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Opérations">Opérations</SelectItem>
                  <SelectItem value="Qualité">Qualité</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">Poste</Label>
              <Input
                id="position"
                placeholder="Poste"
                value={formState.position}
                onChange={(e) => updateForm("position", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Envoi en cours..." : "Envoyer la demande"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
