import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FaceEnroll } from "@/components/auth/FaceEnroll";
import { QrEnroll } from "@/components/auth/QrEnroll";

export default function Settings() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'Superviseur' || user?.role === 'Quality Control';
  const [formData, setFormData] = useState({
    firstName: "Jean",
    lastName: "Dupont",
    email: "jean.dupont@example.com",
    phone: "+33 6 12 34 56 78",
    language: "fr",
    timezone: "Europe/Paris",
    notifications: {
      email: true,
      sms: false,
      push: true,
    },
    theme: "system",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleNotificationChange = (key: string, value: boolean) => {
    setFormData(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: value
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Envoyer les données mises à jour au serveur
    console.log('Paramètres mis à jour:', formData);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Paramètres</h2>
        <p className="text-muted-foreground">
          Gérez vos préférences et vos informations personnelles.
        </p>
      </div>

      <Tabs defaultValue={isSupervisor ? "security" : "account"} className="space-y-4">
        <TabsList>
          {isSupervisor ? (
            <TabsTrigger value="security">Sécurité</TabsTrigger>
          ) : (
            <>
              <TabsTrigger value="account">Mon compte</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="appearance">Apparence</TabsTrigger>
              <TabsTrigger value="security">Sécurité</TabsTrigger>
            </>
          )}
        </TabsList>

        {!isSupervisor && (
        <TabsContent value="account" className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prénom</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="language">Langue</Label>
                <Select
                  value={formData.language}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, language: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez une langue" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">Français</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Español</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Fuseau horaire</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, timezone: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez un fuseau horaire" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Europe/Paris">Paris (UTC+2)</SelectItem>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/New_York">New York (UTC-4)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit">Enregistrer les modifications</Button>
            </div>
          </form>
        </TabsContent>
        )}

        {!isSupervisor && (
        <TabsContent value="notifications" className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Préférences de notification</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notifications">Notifications par email</Label>
                  <p className="text-sm text-muted-foreground">
                    Recevoir des notifications par email
                  </p>
                </div>
                <Switch
                  id="email-notifications"
                  checked={formData.notifications.email}
                  onCheckedChange={(checked) => handleNotificationChange('email', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="sms-notifications">Notifications SMS</Label>
                  <p className="text-sm text-muted-foreground">
                    Recevoir des notifications par SMS
                  </p>
                </div>
                <Switch
                  id="sms-notifications"
                  checked={formData.notifications.sms}
                  onCheckedChange={(checked) => handleNotificationChange('sms', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="push-notifications">Notifications push</Label>
                  <p className="text-sm text-muted-foreground">
                    Recevoir des notifications push
                  </p>
                </div>
                <Switch
                  id="push-notifications"
                  checked={formData.notifications.push}
                  onCheckedChange={(checked) => handleNotificationChange('push', checked)}
                />
              </div>
            </div>
          </div>
        </TabsContent>
        )}

        {!isSupervisor && (
        <TabsContent value="appearance" className="space-y-4">
          <h3 className="text-lg font-medium">Apparence</h3>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Thème</Label>
              <div className="grid grid-cols-3 gap-4">
                {['Clair', 'Sombre', 'Système'].map((theme) => (
                  <div
                    key={theme}
                    className={`border rounded-lg p-4 cursor-pointer ${
                      formData.theme === theme.toLowerCase() ? 'border-primary' : ''
                    }`}
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      theme: theme.toLowerCase()
                    }))}
                  >
                    <div className="font-medium">{theme}</div>
                    <div className="h-2 mt-2 rounded-full bg-muted" />
                    <div className="h-2 mt-1 rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
        )}

        <TabsContent value="security" className="space-y-4">
          <h3 className="text-lg font-medium">Sécurité</h3>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Changer de mot de passe</Label>
              <div className="space-y-4">
                <Input type="password" placeholder="Mot de passe actuel" />
                <Input type="password" placeholder="Nouveau mot de passe" />
                <Input type="password" placeholder="Confirmer le nouveau mot de passe" />
                <Button>Mettre à jour le mot de passe</Button>
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t">
              <Label>Authentification à deux facteurs</Label>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Vérification en deux étapes</p>
                  <p className="text-sm text-muted-foreground">
                    Ajoutez une couche de sécurité supplémentaire à votre compte
                  </p>
                </div>
                <Button variant="outline">Activer</Button>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div>
                <Label className="mb-1 block">Face ID (Computer Vision)</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Enregistrez un descripteur facial lié à votre compte. La prochaine étape consistera
                  à utiliser la webcam pour vous connecter en un regard.
                </p>
                <FaceEnroll />
              </div>
              <div className="pt-4 border-t">
                <Label className="mb-1 block">Badge QR personnel</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Générez un QR unique lié à votre compte, téléchargez-le en image et utilisez-le
                  avec le scanner sur l’écran de connexion.
                </p>
                <QrEnroll />
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
