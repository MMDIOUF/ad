import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  UserCheck,
  UserX,
  KeyRound,
  Eye,
  RotateCcw,
  Users,
  Filter,
  X,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { formatRoleLabel } from "@/lib/roleLabels";
import userService, { type User } from "@/services/api/userService";
import { DGAP_ROLE_CODES } from "@/config/dgapReference";
import type { UserRole } from "@/types/auth";

const PAGE_SIZE = 20;

type SortKey = "fullName" | "role" | "status" | "lastLogin";
type SortDir = "asc" | "desc";

function getRoleGradient(role: string): string {
  if (role.startsWith("DGAP")) return "from-blue-600 to-blue-800";
  if (role.startsWith("DRAP")) return "from-emerald-600 to-emerald-800";
  if (role.startsWith("ETS")) return "from-amber-500 to-amber-700";
  return "from-slate-600 to-slate-800";
}

function getInitials(name: string): string {
  const parts = (name || "").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function generateTempPassword(): string {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789@#!";
  let pwd = "";
  for (let i = 0; i < 12; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  return pwd;
}

function RoleCountBadges({ users }: { users: User[] }) {
  const counts: Record<string, number> = {};
  for (const u of users) {
    const group = u.role.startsWith("DGAP")
      ? "DGAP"
      : u.role.startsWith("DRAP")
      ? "DRAP"
      : u.role.startsWith("ETS")
      ? "ETS"
      : "Autre";
    counts[group] = (counts[group] || 0) + 1;
  }
  const colors: Record<string, string> = {
    DGAP: "bg-blue-100 text-blue-800",
    DRAP: "bg-emerald-100 text-emerald-800",
    ETS: "bg-amber-100 text-amber-800",
    Autre: "bg-slate-100 text-slate-700",
  };
  return (
    <div className="flex flex-wrap gap-1">
      {Object.entries(counts).map(([grp, cnt]) => (
        <span key={grp} className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${colors[grp]}`}>
          {grp} · {cnt}
        </span>
      ))}
    </div>
  );
}

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();

  // Guard: accessible DGAP-DIR et DGAP-DC-RH seulement
  const isAllowed =
    currentUser?.role === "DGAP-DIR" ||
    currentUser?.role === "DGAP-DC-RH" ||
    currentUser?.role === "Super Admin" ||
    currentUser?.role === "Admin";

  if (!isAllowed) return <Navigate to="/unauthorized" replace />;

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Filtres
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Tri
  const [sortKey, setSortKey] = useState<SortKey>("fullName");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  // Dialogs
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    userId: string;
    action: "activate" | "deactivate";
    name: string;
  }>({ open: false, userId: "", action: "activate", name: "" });

  const [roleDialog, setRoleDialog] = useState<{
    open: boolean;
    userId: string;
    currentRole: string;
    name: string;
    selectedRole: string;
  }>({ open: false, userId: "", currentRole: "", name: "", selectedRole: "" });

  const [tempPwdDialog, setTempPwdDialog] = useState<{
    open: boolean;
    userId: string;
    name: string;
    tempPwd: string;
  }>({ open: false, userId: "", name: "", tempPwd: "" });

  // Charger les utilisateurs
  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (err: any) {
      toast({ title: "Erreur de chargement", description: err?.message || "Impossible de charger les agents.", variant: "destructive" });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  // Filtrage + tri
  const filtered = useMemo(() => {
    let list = [...users];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.externalId || "").toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    }
    if (filterRole !== "all") list = list.filter((u) => u.role === filterRole);
    if (filterStatus !== "all") list = list.filter((u) => u.status === filterStatus);

    list.sort((a, b) => {
      let va = (a as any)[sortKey] ?? "";
      let vb = (b as any)[sortKey] ?? "";
      if (typeof va === "string") va = va.toLowerCase();
      if (typeof vb === "string") vb = vb.toLowerCase();
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [users, search, filterRole, filterStatus, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
    setPage(1);
  };

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k
      ? sortDir === "asc"
        ? <ChevronUp className="h-3.5 w-3.5 ml-1 inline" />
        : <ChevronDown className="h-3.5 w-3.5 ml-1 inline" />
      : <ChevronsUpDown className="h-3.5 w-3.5 ml-1 inline text-muted-foreground/50" />;

  // Actions
  const handleToggleStatus = async () => {
    const { userId, action } = confirmDialog;
    try {
      await userService.toggleUserStatus(userId);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, status: action === "activate" ? "active" : "inactive" } : u
        )
      );
      toast({ title: action === "activate" ? "Compte activé" : "Compte désactivé", description: `Le compte de ${confirmDialog.name} a été mis à jour.` });
    } catch (err: any) {
      toast({ title: "Erreur", description: err?.message || "Action impossible.", variant: "destructive" });
    }
    setConfirmDialog((d) => ({ ...d, open: false }));
  };

  const handleChangeRole = async () => {
    const { userId, selectedRole, name } = roleDialog;
    if (!selectedRole || selectedRole === roleDialog.currentRole) {
      setRoleDialog((d) => ({ ...d, open: false }));
      return;
    }
    try {
      await userService.updateUserRole(userId, selectedRole as UserRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: selectedRole as UserRole } : u)));
      toast({ title: "Rôle modifié", description: `Le rôle de ${name} est maintenant ${selectedRole}.` });
    } catch (err: any) {
      toast({ title: "Erreur", description: err?.message || "Impossible de changer le rôle.", variant: "destructive" });
    }
    setRoleDialog((d) => ({ ...d, open: false }));
  };

  const handleResetPassword = async () => {
    const { userId, tempPwd, name } = tempPwdDialog;
    try {
      await userService.resetUserPassword(userId, tempPwd);
      toast({ title: "Mot de passe réinitialisé", description: `Mot de passe temporaire envoyé/noté pour ${name}.` });
    } catch (err: any) {
      toast({ title: "Erreur", description: err?.message || "Réinitialisation impossible.", variant: "destructive" });
    }
    setTempPwdDialog((d) => ({ ...d, open: false }));
  };

  const activeCount = users.filter((u) => u.status === "active").length;
  const totalCount = users.length;

  return (
    <div className="space-y-6">
      {/* ───── En-tête ───── */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Gestion des Agents</h1>
            <p className="text-sm text-muted-foreground">Administration des comptes DGAP</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={loadUsers} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          Actualiser
        </Button>
      </motion.div>

      {/* ───── Stats ───── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="grid grid-cols-2 sm:grid-cols-3 gap-3"
      >
        <Card className="shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <Users className="h-8 w-8 text-primary/70 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold">{totalCount}</p>
              <p className="text-xs text-muted-foreground">Agents total</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <CheckCircle2 className="h-8 w-8 text-green-500/70 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold text-green-600">{activeCount}</p>
              <p className="text-xs text-muted-foreground">Actifs</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-2">Par groupe de rôle</p>
            <RoleCountBadges users={users} />
          </CardContent>
        </Card>
      </motion.div>

      {/* ───── Filtres ───── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Rechercher nom, e-mail, matricule…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
          {search && (
            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => { setSearch(""); setPage(1); }}>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Select value={filterRole} onValueChange={(v) => { setFilterRole(v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Rôle" />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            <SelectItem value="all">Tous les rôles</SelectItem>
            {DGAP_ROLE_CODES.map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1); }}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous</SelectItem>
            <SelectItem value="active">Actifs</SelectItem>
            <SelectItem value="inactive">Inactifs</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* ───── Tableau ───── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        className="rounded-xl border bg-background shadow-sm overflow-hidden"
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-10 pl-4" />
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("fullName")}>
                  Nom / Prénom <SortIcon k="fullName" />
                </TableHead>
                <TableHead className="hidden md:table-cell">Matricule</TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("role")}>
                  Rôle <SortIcon k="role" />
                </TableHead>
                <TableHead className="hidden lg:table-cell">Établissement</TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort("status")}>
                  Statut <SortIcon k="status" />
                </TableHead>
                <TableHead className="hidden xl:table-cell cursor-pointer select-none" onClick={() => toggleSort("lastLogin")}>
                  Dernière connexion <SortIcon k="lastLogin" />
                </TableHead>
                <TableHead className="text-right pr-4">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="sync">
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Chargement…
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      Aucun agent trouvé avec ces critères.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((u, idx) => {
                    const initials = getInitials(u.fullName);
                    const grad = getRoleGradient(u.role);
                    const isActive = u.status === "active";
                    const lastLoginDate = u.lastLogin
                      ? new Date(u.lastLogin).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
                      : "—";
                    return (
                      <motion.tr
                        key={u.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.03, duration: 0.2 }}
                        className="group hover:bg-muted/30 transition-colors"
                      >
                        {/* Avatar */}
                        <TableCell className="pl-4 py-3">
                          <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${grad} flex items-center justify-center flex-shrink-0`}>
                            <span className="text-[11px] font-bold text-white">{initials}</span>
                          </div>
                        </TableCell>

                        {/* Nom */}
                        <TableCell className="py-3">
                          <div>
                            <p className="text-sm font-medium">{u.fullName}</p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </TableCell>

                        {/* Matricule */}
                        <TableCell className="hidden md:table-cell py-3">
                          <span className="font-mono text-xs text-muted-foreground">{u.externalId || u.id}</span>
                        </TableCell>

                        {/* Rôle */}
                        <TableCell className="py-3">
                          <Badge variant="secondary" className="text-xs max-w-[120px] truncate" title={formatRoleLabel(u.role)}>
                            {u.role}
                          </Badge>
                        </TableCell>

                        {/* Établissement */}
                        <TableCell className="hidden lg:table-cell py-3 text-xs text-muted-foreground">
                          {u.department || "—"}
                        </TableCell>

                        {/* Statut */}
                        <TableCell className="py-3">
                          <div className="flex items-center gap-1.5">
                            <Switch
                              checked={isActive}
                              onCheckedChange={() =>
                                setConfirmDialog({
                                  open: true,
                                  userId: u.id,
                                  action: isActive ? "deactivate" : "activate",
                                  name: u.fullName,
                                })
                              }
                              className="scale-75 origin-left"
                            />
                            {isActive ? (
                              <span className="text-xs text-green-600 font-medium hidden sm:inline">Actif</span>
                            ) : (
                              <span className="text-xs text-muted-foreground hidden sm:inline">Inactif</span>
                            )}
                          </div>
                        </TableCell>

                        {/* Dernière connexion */}
                        <TableCell className="hidden xl:table-cell py-3 text-xs text-muted-foreground">
                          {lastLoginDate}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="pr-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            {/* Voir profil */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Voir le profil"
                              onClick={() => window.location.assign(`/profile?userId=${u.id}`)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>

                            {/* Modifier rôle */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Modifier le rôle"
                              onClick={() =>
                                setRoleDialog({
                                  open: true,
                                  userId: u.id,
                                  currentRole: u.role,
                                  name: u.fullName,
                                  selectedRole: u.role,
                                })
                              }
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </Button>

                            {/* Activer/Désactiver */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-7 w-7 ${isActive ? "text-red-500 hover:text-red-700" : "text-green-600 hover:text-green-800"}`}
                              title={isActive ? "Désactiver le compte" : "Activer le compte"}
                              onClick={() =>
                                setConfirmDialog({
                                  open: true,
                                  userId: u.id,
                                  action: isActive ? "deactivate" : "activate",
                                  name: u.fullName,
                                })
                              }
                            >
                              {isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            </Button>

                            {/* Réinitialiser mot de passe */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title="Réinitialiser le mot de passe"
                              onClick={() => {
                                const pwd = generateTempPassword();
                                setTempPwdDialog({ open: true, userId: u.id, name: u.fullName, tempPwd: pwd });
                              }}
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    );
                  })
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      </motion.div>

      {/* ───── Pagination ───── */}
      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {filtered.length} agent{filtered.length > 1 ? "s" : ""} — page {page} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="gap-1"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ───── Dialog confirmation statut ───── */}
      <Dialog open={confirmDialog.open} onOpenChange={(o) => setConfirmDialog((d) => ({ ...d, open: o }))}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {confirmDialog.action === "deactivate" ? (
                <XCircle className="h-5 w-5 text-red-500" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              )}
              {confirmDialog.action === "deactivate" ? "Désactiver le compte" : "Activer le compte"}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog.action === "deactivate"
                ? `Êtes-vous sûr de vouloir désactiver le compte de ${confirmDialog.name} ? Il ne pourra plus se connecter.`
                : `Activer le compte de ${confirmDialog.name} lui permettra de se connecter à nouveau.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmDialog((d) => ({ ...d, open: false }))}>
              Annuler
            </Button>
            <Button
              variant={confirmDialog.action === "deactivate" ? "destructive" : "default"}
              onClick={handleToggleStatus}
            >
              {confirmDialog.action === "deactivate" ? "Désactiver" : "Activer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ───── Dialog changement de rôle ───── */}
      <Dialog open={roleDialog.open} onOpenChange={(o) => setRoleDialog((d) => ({ ...d, open: o }))}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Modifier le rôle
            </DialogTitle>
            <DialogDescription>
              Changer le rôle de {roleDialog.name}. Actuellement : <strong>{roleDialog.currentRole}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Select
              value={roleDialog.selectedRole}
              onValueChange={(v) => setRoleDialog((d) => ({ ...d, selectedRole: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un rôle" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {DGAP_ROLE_CODES.map((r) => (
                  <SelectItem key={r} value={r}>
                    <span className="font-mono text-xs">{r}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{formatRoleLabel(r)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRoleDialog((d) => ({ ...d, open: false }))}>
              Annuler
            </Button>
            <Button onClick={handleChangeRole} disabled={roleDialog.selectedRole === roleDialog.currentRole}>
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ───── Dialog réinitialisation mot de passe ───── */}
      <Dialog open={tempPwdDialog.open} onOpenChange={(o) => setTempPwdDialog((d) => ({ ...d, open: o }))}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-500" />
              Réinitialiser le mot de passe
            </DialogTitle>
            <DialogDescription>
              Un mot de passe temporaire sera attribué à <strong>{tempPwdDialog.name}</strong>.
              Copiez-le et transmettez-le à l'agent par voie sécurisée.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
              <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
              <p className="font-mono text-sm font-bold tracking-wider">{tempPwdDialog.tempPwd}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              L'agent devra changer ce mot de passe dès sa prochaine connexion.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setTempPwdDialog((d) => ({ ...d, open: false }))}>
              Annuler
            </Button>
            <Button
              onClick={handleResetPassword}
              className="gap-2"
            >
              <KeyRound className="h-4 w-4" />
              Réinitialiser
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
