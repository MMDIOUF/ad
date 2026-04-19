import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Shield,
  Activity,
  Settings2,
  Save,
  Eye,
  EyeOff,
  Bell,
  Moon,
  CheckCircle2,
  XCircle,
  Clock,
  LogIn,
  LogOut as LogOutIcon,
  Edit3,
  Phone,
  Mail,
  Building2,
  BadgeCheck,
  AlertCircle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { formatRoleLabel } from "@/lib/roleLabels";
import userService from "@/services/api/userService";
import logService from "@/services/api/logService";
import { ConnectionLog } from "@/types/logs";

// Couleur de l'avatar selon le groupe de rôle
function getRoleGradient(role: string): string {
  if (role.startsWith("DGAP")) return "from-blue-600 to-blue-800";
  if (role.startsWith("DRAP")) return "from-emerald-600 to-emerald-800";
  if (role.startsWith("ETS")) return "from-amber-500 to-amber-700";
  if (role === "Super Admin" || role === "Admin") return "from-purple-600 to-purple-800";
  return "from-slate-600 to-slate-800";
}

function getRoleBadgeColor(role: string): string {
  if (role.startsWith("DGAP")) return "bg-blue-100 text-blue-800 border-blue-200";
  if (role.startsWith("DRAP")) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (role.startsWith("ETS")) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-slate-100 text-slate-800 border-slate-200";
}

function getPasswordStrength(pwd: string): { score: number; label: string; color: string } {
  if (!pwd) return { score: 0, label: "", color: "bg-gray-200" };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { score, label: "Très faible", color: "bg-red-500" };
  if (score === 2) return { score, label: "Faible", color: "bg-orange-500" };
  if (score === 3) return { score, label: "Moyen", color: "bg-yellow-500" };
  if (score === 4) return { score, label: "Fort", color: "bg-lime-500" };
  return { score, label: "Très fort", color: "bg-green-500" };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatLogAction(action: string): string {
  const map: Record<string, string> = {
    login: "Connexion",
    logout: "Déconnexion",
    update_profile: "Mise à jour du profil",
    change_password: "Changement de mot de passe",
    view_dashboard: "Consultation tableau de bord",
    create_task: "Création de tâche",
    update_task: "Mise à jour de tâche",
    create_project: "Création de mission",
    view_report: "Consultation d'un rapport",
  };
  return map[action] || action;
}

// Animations
const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.4, ease: "easeOut" },
  }),
};

const tabContentVariants = {
  hidden: { opacity: 0, x: 10 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, x: -10, transition: { duration: 0.2 } },
};

export default function UserProfile() {
  const { user, updateUserProfile } = useAuth();
  const { toast } = useToast();

  // Formulaire infos
  const [formData, setFormData] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    phoneNumber: user?.phoneNumber || "",
    department: user?.department || "",
    position: user?.position || "",
  });
  const [isSavingInfo, setIsSavingInfo] = useState(false);

  // Sécurité
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const pwdStrength = getPasswordStrength(passwordForm.next);

  // Activité
  const [logs, setLogs] = useState<ConnectionLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Préférences
  const [notifEmail, setNotifEmail] = useState(false);
  const [darkMode, setDarkMode] = useState(() =>
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : false
  );

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || "",
        email: user.email || "",
        phoneNumber: user.phoneNumber || "",
        department: user.department || "",
        position: user.position || "",
      });
    }
  }, [user]);

  const loadLogs = async () => {
    if (!user) return;
    setLogsLoading(true);
    try {
      const all = await logService.list();
      const mine = all
        .filter((l) => l.userId === user.id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 20);
      setLogs(mine);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleSaveInfo = async () => {
    setIsSavingInfo(true);
    try {
      await userService.updateMe(formData);
      await updateUserProfile(formData);
      toast({ title: "Profil mis à jour", description: "Vos informations ont été sauvegardées." });
    } catch (err: any) {
      toast({ title: "Erreur", description: err?.message || "Impossible de sauvegarder.", variant: "destructive" });
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.current || !passwordForm.next || !passwordForm.confirm) {
      toast({ title: "Champs requis", description: "Renseignez tous les champs.", variant: "destructive" });
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      toast({ title: "Confirmation invalide", description: "Les mots de passe ne correspondent pas.", variant: "destructive" });
      return;
    }
    if (passwordForm.next.length < 8) {
      toast({ title: "Mot de passe trop court", description: "Minimum 8 caractères.", variant: "destructive" });
      return;
    }
    setIsSavingPassword(true);
    try {
      await userService.updatePassword(passwordForm.current, passwordForm.next);
      toast({ title: "Mot de passe mis à jour", description: "Votre mot de passe a été changé avec succès." });
      setPasswordForm({ current: "", next: "", confirm: "" });
    } catch (err: any) {
      toast({ title: "Échec", description: err?.message || "Impossible de changer le mot de passe.", variant: "destructive" });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleToggleDark = (val: boolean) => {
    setDarkMode(val);
    document.documentElement.classList.toggle("dark", val);
    try { localStorage.setItem("theme", val ? "dark" : "light"); } catch {}
  };

  if (!user) return null;

  const initials = getInitials(user.fullName || user.email || "U");
  const gradient = getRoleGradient(user.role);
  const roleBadge = getRoleBadgeColor(user.role);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* ───── Hero Header ───── */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-6 shadow-sm"
      >
        {/* Fond décoratif */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Avatar */}
          <div className={`relative h-20 w-20 flex-shrink-0 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
            <span className="text-2xl font-bold text-white">{initials}</span>
            <div className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-white ${user.status === "active" ? "bg-green-500" : "bg-gray-400"}`} />
          </div>

          {/* Infos */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-foreground truncate">{user.fullName || "—"}</h1>
              <Badge className={`text-xs border ${roleBadge}`}>
                <BadgeCheck className="h-3 w-3 mr-1" />
                {user.role}
              </Badge>
              <Badge variant={user.status === "active" ? "default" : "secondary"} className="text-xs">
                {user.status === "active" ? (
                  <><CheckCircle2 className="h-3 w-3 mr-1" />Actif</>
                ) : (
                  <><XCircle className="h-3 w-3 mr-1" />Inactif</>
                )}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{formatRoleLabel(user.role)}</p>
            {user.email && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </p>
            )}
            {(user as any).externalId && (
              <p className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" />
                Matricule : {(user as any).externalId}
              </p>
            )}
          </div>

          {/* Dernière connexion */}
          {user.lastLogin && (
            <div className="text-right text-xs text-muted-foreground space-y-0.5 flex-shrink-0">
              <p className="flex items-center gap-1 justify-end">
                <Clock className="h-3.5 w-3.5" />
                Dernière connexion
              </p>
              <p className="font-medium">
                {new Date(user.lastLogin).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          )}
        </div>
      </motion.div>

      {/* ───── Onglets ───── */}
      <Tabs defaultValue="info" className="space-y-4" onValueChange={(v) => { if (v === "activity") loadLogs(); }}>
        <TabsList className="grid w-full grid-cols-4 h-auto gap-1 rounded-xl bg-muted p-1">
          {[
            { value: "info", label: "Informations", icon: User },
            { value: "security", label: "Sécurité", icon: Shield },
            { value: "activity", label: "Activité", icon: Activity },
            { value: "preferences", label: "Préférences", icon: Settings2 },
          ].map(({ value, label, icon: Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="flex items-center gap-1.5 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm"
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── Informations ── */}
        <TabsContent value="info" asChild>
          <AnimatePresence mode="wait">
            <motion.div key="info" variants={tabContentVariants} initial="hidden" animate="visible" exit="exit" className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: "Nom complet", key: "fullName", icon: User, type: "text" },
                  { label: "Adresse e-mail", key: "email", icon: Mail, type: "email" },
                  { label: "Téléphone", key: "phoneNumber", icon: Phone, type: "tel" },
                  { label: "Département / Service", key: "department", icon: Building2, type: "text" },
                  { label: "Poste / Fonction", key: "position", icon: Edit3, type: "text" },
                ].map((field, i) => (
                  <motion.div key={field.key} custom={i} variants={cardVariants} initial="hidden" animate="visible">
                    <Card className="border-0 shadow-sm bg-background/60 backdrop-blur-sm">
                      <CardContent className="p-4 space-y-2">
                        <Label className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide">
                          <field.icon className="h-3.5 w-3.5" />
                          {field.label}
                        </Label>
                        <Input
                          type={field.type}
                          value={(formData as any)[field.key]}
                          onChange={(e) => setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          className="h-9"
                        />
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
              <motion.div custom={5} variants={cardVariants} initial="hidden" animate="visible" className="flex justify-end">
                <Button onClick={handleSaveInfo} disabled={isSavingInfo} className="gap-2">
                  <Save className="h-4 w-4" />
                  {isSavingInfo ? "Sauvegarde..." : "Sauvegarder"}
                </Button>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </TabsContent>

        {/* ── Sécurité ── */}
        <TabsContent value="security" asChild>
          <AnimatePresence mode="wait">
            <motion.div key="security" variants={tabContentVariants} initial="hidden" animate="visible" exit="exit">
              <Card className="shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    Changement de mot de passe
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Ancien mot de passe */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Mot de passe actuel</Label>
                    <div className="relative">
                      <Input
                        type={showPasswords.current ? "text" : "password"}
                        value={passwordForm.current}
                        onChange={(e) => setPasswordForm((p) => ({ ...p, current: e.target.value }))}
                        placeholder="••••••••"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPasswords((p) => ({ ...p, current: !p.current }))}
                      >
                        {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Nouveau mot de passe */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Nouveau mot de passe</Label>
                    <div className="relative">
                      <Input
                        type={showPasswords.next ? "text" : "password"}
                        value={passwordForm.next}
                        onChange={(e) => setPasswordForm((p) => ({ ...p, next: e.target.value }))}
                        placeholder="••••••••"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPasswords((p) => ({ ...p, next: !p.next }))}
                      >
                        {showPasswords.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {/* Indicateur de force */}
                    {passwordForm.next && (
                      <div className="space-y-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <div
                              key={n}
                              className={`h-1 flex-1 rounded-full transition-all ${n <= pwdStrength.score ? pwdStrength.color : "bg-gray-200"}`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">{pwdStrength.label}</p>
                      </div>
                    )}
                  </div>

                  {/* Confirmation */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Confirmer le nouveau mot de passe</Label>
                    <div className="relative">
                      <Input
                        type={showPasswords.confirm ? "text" : "password"}
                        value={passwordForm.confirm}
                        onChange={(e) => setPasswordForm((p) => ({ ...p, confirm: e.target.value }))}
                        placeholder="••••••••"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPasswords((p) => ({ ...p, confirm: !p.confirm }))}
                      >
                        {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {passwordForm.confirm && passwordForm.next && passwordForm.next !== passwordForm.confirm && (
                      <p className="text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" /> Les mots de passe ne correspondent pas.
                      </p>
                    )}
                  </div>

                  <Button onClick={handleChangePassword} disabled={isSavingPassword} className="w-full gap-2">
                    <Shield className="h-4 w-4" />
                    {isSavingPassword ? "Mise à jour..." : "Changer le mot de passe"}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </TabsContent>

        {/* ── Activité ── */}
        <TabsContent value="activity" asChild>
          <AnimatePresence mode="wait">
            <motion.div key="activity" variants={tabContentVariants} initial="hidden" animate="visible" exit="exit">
              <Card className="shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    Dernières activités
                    <Badge variant="secondary" className="ml-auto text-xs">{logs.length} entrées</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {logsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    </div>
                  ) : logs.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      Aucune activité enregistrée.
                    </div>
                  ) : (
                    <div className="relative space-y-0">
                      {/* Ligne verticale de la timeline */}
                      <div className="absolute left-4 top-2 bottom-2 w-px bg-border" />
                      {logs.map((log, i) => {
                        const isLogin = log.action === "login";
                        const isLogout = log.action === "logout";
                        const ts = log.timestamp instanceof Date ? log.timestamp : new Date(log.timestamp);
                        return (
                          <motion.div
                            key={`${log.userId}-${i}`}
                            custom={i}
                            variants={cardVariants}
                            initial="hidden"
                            animate="visible"
                            className="flex gap-4 pb-4"
                          >
                            {/* Dot */}
                            <div className={`relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 ${isLogin ? "border-green-400 bg-green-50 text-green-600" : isLogout ? "border-red-300 bg-red-50 text-red-500" : "border-blue-300 bg-blue-50 text-blue-500"}`}>
                              {isLogin ? <LogIn className="h-3.5 w-3.5" /> : isLogout ? <LogOutIcon className="h-3.5 w-3.5" /> : <Activity className="h-3.5 w-3.5" />}
                            </div>
                            {/* Contenu */}
                            <div className="flex-1 min-w-0 pt-1">
                              <p className="text-sm font-medium">{formatLogAction(log.action)}</p>
                              <p className="text-xs text-muted-foreground">
                                {ts.toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                                {(log as any).device && ` · ${String((log as any).device).slice(0, 40)}`}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </TabsContent>

        {/* ── Préférences ── */}
        <TabsContent value="preferences" asChild>
          <AnimatePresence mode="wait">
            <motion.div key="preferences" variants={tabContentVariants} initial="hidden" animate="visible" exit="exit" className="space-y-4">
              {[
                {
                  title: "Notifications e-mail",
                  description: "Recevoir des alertes et résumés d'activité par e-mail.",
                  icon: Bell,
                  checked: notifEmail,
                  onChange: setNotifEmail,
                  badge: "Bientôt disponible",
                },
                {
                  title: "Mode sombre",
                  description: "Basculer l'interface en thème sombre.",
                  icon: Moon,
                  checked: darkMode,
                  onChange: handleToggleDark,
                  badge: null,
                },
              ].map(({ title, description, icon: Icon, checked, onChange, badge }, i) => (
                <motion.div key={title} custom={i} variants={cardVariants} initial="hidden" animate="visible">
                  <Card className="shadow-sm">
                    <CardContent className="flex items-center gap-4 p-4">
                      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{title}</p>
                          {badge && <Badge variant="secondary" className="text-xs">{badge}</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">{description}</p>
                      </div>
                      <Switch
                        checked={checked}
                        onCheckedChange={onChange as (v: boolean) => void}
                      />
                    </CardContent>
                  </Card>
                </motion.div>
              ))}

              <Separator />
              <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible">
                <Card className="shadow-sm border-dashed">
                  <CardContent className="p-4 text-center text-xs text-muted-foreground">
                    D'autres préférences (langue, fuseau horaire, accessibilité) seront disponibles prochainement.
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </TabsContent>
      </Tabs>
    </div>
  );
}
