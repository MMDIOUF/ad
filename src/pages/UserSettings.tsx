import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/use-toast";
import { FaceEnroll } from "@/components/auth/FaceEnroll";
import { QrEnroll } from "@/components/auth/QrEnroll";

export default function UserSettings() {
  const { user } = useAuth();
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!passwords.currentPassword) {
      setError("Le mot de passe actuel est requis");
      return;
    }

    if (passwords.newPassword.length < 6) {
      setError("Le nouveau mot de passe doit contenir au moins 6 caractères");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      toast({
        title: "Mot de passe mis à jour",
        description: "Votre mot de passe a été modifié avec succès.",
      });
    }, 1000);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Tabs defaultValue="security" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="password">Mot de passe</TabsTrigger>
          <TabsTrigger value="security">Connexion rapide</TabsTrigger>
        </TabsList>

        <TabsContent value="password">
          <Card>
            <CardHeader>
              <CardTitle>Mot de passe</CardTitle>
              <CardDescription>Modifiez votre mot de passe</CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Connecté en tant que:</p>
                    <p className="bg-muted p-2 rounded">{user?.fullName || user?.email}</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Mot de passe actuel</label>
                    <Input
                      name="currentPassword"
                      type="password"
                      value={passwords.currentPassword}
                      onChange={handleChange}
                      autoComplete="current-password"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Nouveau mot de passe</label>
                    <Input
                      name="newPassword"
                      type="password"
                      value={passwords.newPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Confirmer le nouveau mot de passe</label>
                    <Input
                      name="confirmPassword"
                      type="password"
                      value={passwords.confirmPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                    />
                  </div>

                  {error && (
                    <div className="bg-red-50 text-red-600 p-2 rounded text-sm">
                      {error}
                    </div>
                  )}
                </div>
              </form>
            </CardContent>

            <CardFooter>
              <Button
                type="submit"
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? "Mise à jour..." : "Mettre à jour le mot de passe"}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Connexion rapide</CardTitle>
              <CardDescription>
                Configurez les options de connexion sans clavier&nbsp;: Face ID et badge QR personnel.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-medium mb-1">Face ID (Computer Vision)</h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Enregistrez un descripteur facial lié à votre compte. À terme, la webcam sera
                  utilisée pour vous connecter en un regard depuis l’écran de connexion.
                </p>
                <FaceEnroll />
              </div>
              <div className="border-t pt-4">
                <h3 className="font-medium mb-1">Badge QR personnel</h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Générez un QR unique lié à votre compte, téléchargez-le en image et utilisez-le
                  depuis l’écran de connexion via la caméra.
                </p>
                <QrEnroll />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

