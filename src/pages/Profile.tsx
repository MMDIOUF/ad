import { useMemo, lazy, Suspense } from "react";
import { Building2, ShieldCheck, Fingerprint, UserRound, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
const FaceEnroll = lazy(async () => {
  const module = await import("@/components/auth/FaceEnroll");
  return { default: module.FaceEnroll };
});

const QrEnroll = lazy(async () => {
  const module = await import("@/components/auth/QrEnroll");
  return { default: module.QrEnroll };
});

const Profile = () => {
  const { user } = useAuth();
  const isTeleop = user?.role === "Téléopérateur";

  const pointageLabel = useMemo(() => {
    const base = user?.lastLogin ? new Date(user.lastLogin) : new Date();
    if (Number.isNaN(base.getTime())) return "Non disponible";
    return base.toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [user?.lastLogin]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 md:py-5">
      <div className="mb-4">
        <h2 className="text-3xl font-bold tracking-tight">Fiche Agent</h2>
        <p className="text-muted-foreground">
          Direction générale de l&apos;Administration pénitentiaire (DGAP) — informations de service
          et sécurité d&apos;accès.
        </p>
      </div>

      <Card className="mb-4">
        <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border bg-background/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Agent</p>
            <p className="mt-1 font-semibold">{user?.fullName || "Non renseigné"}</p>
          </div>
          <div className="rounded-lg border bg-background/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Fonction</p>
            <p className="mt-1 font-semibold">{user?.role || "Non renseigné"}</p>
          </div>
          <div className="rounded-lg border bg-background/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Prise de service</p>
            <p className="mt-1 font-semibold">{pointageLabel}</p>
          </div>
          <div className="rounded-lg border bg-background/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Statut du compte</p>
            <p className="mt-1 font-semibold capitalize">{user?.status || "actif"}</p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="identity" className="space-y-3 mt-3">
        <TabsList className="flex overflow-x-auto gap-1 border-b border-gray-200 -mx-4 px-4 md:mx-0 md:px-0">
          <TabsTrigger value="identity">Identité administrative</TabsTrigger>
          <TabsTrigger value="security">Sécurité et accès</TabsTrigger>
        </TabsList>

        <TabsContent value="identity">
          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserRound className="h-4 w-4 text-primary" />
                  Références agent
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Nom complet</Label>
                  <Input value={user?.fullName || ""} readOnly />
                </div>
                <div className="space-y-2">
                  <Label>Adresse e-mail institutionnelle</Label>
                  <Input value={user?.email || ""} readOnly />
                </div>
                <div className="space-y-2">
                  <Label>Identifiant interne</Label>
                  <Input value={user?.id || ""} readOnly />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="h-4 w-4 text-primary" />
                  Positionnement DGAP
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Ce profil est rattaché au dispositif opérationnel de la DGAP pour l&apos;exécution
                  des décisions judiciaires, la gestion des mesures de détention provisoire
                  et le suivi des actions d&apos;insertion/réinsertion.
                </p>
                <p>
                  Les journaux d&apos;activité et événements de connexion sont conservés à des fins
                  de traçabilité, de contrôle interne et de conformité de service.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="rounded-lg border bg-card p-4 md:p-5 space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Sécurité et authentification
            </h4>
            <div className="grid gap-2 text-sm text-muted-foreground">
              <p>
                Les facteurs d&apos;authentification ci-dessous sont nominatifs et liés à votre compte DGAP.
              </p>
              <p>
                Utilisez-les pour accélérer l&apos;accès tout en respectant les exigences de contrôle.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border bg-background/40 p-4">
                <Label className="mb-2 block flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-primary" />
                  Changement de mot de passe
                </Label>
                <div className="grid gap-2">
                  <Input type="password" placeholder="Mot de passe actuel" />
                  <Input type="password" placeholder="Nouveau mot de passe" />
                  <Input type="password" placeholder="Confirmer le nouveau mot de passe" />
                </div>
                <Button className="mt-3 w-full">Mettre à jour le mot de passe</Button>
              </div>

              {!isTeleop && (
                <div className="rounded-lg border bg-background/40 p-4">
                  <Label className="mb-2 block flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Protection renforcée
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Activez l&apos;authentification renforcée pour les opérations sensibles
                    (gestion utilisateurs, paramètres critiques, supervision).
                  </p>
                  <Button variant="outline" className="mt-3 w-full">Activer la protection</Button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="rounded-lg border bg-background/40 p-4">
                <Label className="mb-1 block flex items-center gap-2">
                  <Fingerprint className="h-4 w-4 text-primary" />
                  Face ID (Computer Vision)
                </Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Enregistrez un descripteur facial lié à votre compte. Une future étape utilisera la webcam
                  pour vous connecter automatiquement depuis l’écran de connexion.
                </p>
                <Suspense fallback={<div className="text-xs text-muted-foreground">Chargement Face ID...</div>}>
                  <FaceEnroll />
                </Suspense>
              </div>
              <div className="rounded-lg border bg-background/40 p-4">
                <Label className="mb-1 block">Badge QR personnel</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Générez un QR unique lié à votre compte, téléchargez-le en image puis utilisez-le avec le
                  scanner de l’écran de connexion.
                </p>
                <Suspense fallback={<div className="text-xs text-muted-foreground">Chargement module QR...</div>}>
                  <QrEnroll />
                </Suspense>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
