import { useState } from "react";
import { Camera, Mail, Phone, Calendar, MapPin, Pencil, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { FaceEnroll } from "@/components/auth/FaceEnroll";
import { QrEnroll } from "@/components/auth/QrEnroll";

const initialProfile = {
  firstName: "Jean",
  lastName: "Dupont",
  email: "jean.dupont@example.com",
  phone: "+33 6 12 34 56 78",
  role: "Administrateur",
  department: "Direction",
  location: "Paris, France",
  hireDate: "15/01/2020",
  bio: "Passionné par la gestion d'équipe et l'optimisation des processus.",
  skills: ["Gestion de projet", "Analyse de données", "Leadership"],
  avatar: ""
};

const Profile = () => {
  const [profile, setProfile] = useState(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const { user } = useAuth();
  const isTeleop = user?.role === 'Téléopérateur';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addSkill = () => {
    if (newSkill.trim() && !profile.skills.includes(newSkill)) {
      setProfile(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()]
      }));
      setNewSkill("");
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setProfile(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsEditing(false);
    console.log("Profil mis à jour:", profile);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-8">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 md:gap-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Mon Profil</h2>
          <p className="text-muted-foreground">Gérez vos informations personnelles et vos paramètres</p>
        </div>
      </div>

      <Tabs defaultValue="account" className="space-y-4 mt-4">
        <TabsList className="flex overflow-x-auto gap-1 border-b border-gray-200 -mx-4 px-4 md:mx-0 md:px-0">
          <TabsTrigger value="account">Paramètres</TabsTrigger>
          <TabsTrigger value="security">Connexion rapide</TabsTrigger>
        </TabsList>

        <TabsContent value="account">
          <div className="rounded-lg border bg-card p-6">
            <h4 className="font-medium mb-6">Paramètres du compte</h4>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Changer de mot de passe</Label>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input type="password" placeholder="Mot de passe actuel" />
                  <Input type="password" placeholder="Nouveau mot de passe" />
                  <Input type="password" placeholder="Confirmer le mot de passe" />
                </div>
                <Button className="mt-2">Mettre à jour le mot de passe</Button>
              </div>

              {!isTeleop && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Authentification à deux facteurs</Label>
                      <p className="text-sm text-muted-foreground">
                        Ajoutez une couche de sécurité supplémentaire à votre compte
                      </p>
                    </div>
                    <Button variant="outline">Activer</Button>
                  </div>
                </div>
              )}

              {!isTeleop && (
                <div className="space-y-4 pt-4 border-t">
                  <div>
                    <Label>Supprimer le compte</Label>
                    <p className="text-sm text-muted-foreground">
                      Cette action est irréversible. Toutes vos données seront définitivement supprimées.
                    </p>
                  </div>
                  <Button variant="destructive">Supprimer mon compte</Button>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="rounded-lg border bg-card p-6 space-y-6">
            <h4 className="font-medium mb-2">Connexion rapide</h4>
            <p className="text-sm text-muted-foreground">
              Configurez vos options de connexion sans clavier&nbsp;: Face ID et badge QR personnel. Ces
              options sont liées directement à votre compte dans la base PostgreSQL.
            </p>
            <div className="space-y-4">
              <div>
                <Label className="mb-1 block">Face ID (Computer Vision)</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Enregistrez un descripteur facial lié à votre compte. Une future étape utilisera la webcam
                  pour vous connecter automatiquement depuis l’écran de connexion.
                </p>
                <FaceEnroll />
              </div>
              <div className="pt-4 border-t">
                <Label className="mb-1 block">Badge QR personnel</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Générez un QR unique lié à votre compte, téléchargez-le en image puis utilisez-le avec le
                  scanner de l’écran de connexion.
                </p>
                <QrEnroll />
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
