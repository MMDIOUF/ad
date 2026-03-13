import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Search, UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import mockUserService from "@/services/api/mockUserService";
import activityLogService from "@/services/activityLogService";

// Types
interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
  lastLogin?: string;
}

export default function MonEquipePage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [allTeleops, setAllTeleops] = useState<any[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Helpers stockage équipe superviseur
  const TEAM_KEY = (supId: string) => `supervisor_team_${supId}`;
  const loadTeamIds = (supId: string): string[] => {
    try {
      const raw = localStorage.getItem(TEAM_KEY(supId));
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  };
  const saveTeamIds = (supId: string, ids: string[]) => {
    try { localStorage.setItem(TEAM_KEY(supId), JSON.stringify(ids)); } catch {}
  };

  // Dernière connexion depuis les journaux
  const getLastLoginFromLogs = (memberId: string): string | undefined => {
    try {
      const logs = activityLogService.getAll();
      const last = logs
        .filter(l => l.userId === memberId && l.action === 'login')
        .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      return last?.timestamp;
    } catch { return undefined; }
  };

  // Charger utilisateurs et équipe
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const [teleops, logs] = await Promise.all([
          mockUserService.getUsersByRole('Téléopérateur'),
          activityLogService.getAll()
        ]);

        if (!mounted) return;
        setAllTeleops(teleops as any);

        const supId = user?.id || 'SUP';
        const teamIds = loadTeamIds(supId);
        
        const mapped: TeamMember[] = (teleops as any[])
          .filter(u => teamIds.includes(u.id))
          .map(u => {
            const userLogs = logs
              .filter(l => l.userId === u.id && l.action === 'login')
              .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
            
            return {
              id: u.id,
              fullName: u.fullName || u.email || u.id,
              email: u.email,
              role: u.role,
              status: (u.status === 'inactive' ? 'inactive' : 'active') as any,
              lastLogin: userLogs[0]?.timestamp || u.lastLogin || undefined
            };
          });
        setTeamMembers(mapped);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Filtrer les membres de l'équipe en fonction du terme de recherche
  const filteredMembers = teamMembers.filter((member) =>
    member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Obtenir les initiales d'un nom complet
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase();
  };

  // Obtenir la couleur de statut
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'inactive':
        return 'bg-red-500';
      case 'pending':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  // Formater la date de dernière connexion
  const formatLastLogin = (date?: string) => {
    if (!date) return 'Jamais connecté';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Ajouter / retirer un membre
  const addMember = (memberId: string) => {
    const supId = user?.id || 'SUP';
    const ids = new Set(loadTeamIds(supId));
    if (ids.has(memberId)) return;
    ids.add(memberId);
    saveTeamIds(supId, Array.from(ids));
    const u = allTeleops.find(x => x.id === memberId);
    if (u) {
      setTeamMembers(prev => ([
        ...prev,
        {
          id: u.id,
          fullName: u.fullName || u.email || u.id,
          email: u.email,
          role: u.role,
          status: (u.status === 'inactive' ? 'inactive' : 'active') as any,
          lastLogin: getLastLoginFromLogs(u.id) || u.lastLogin || undefined
        }
      ]));
    }
  };

  const removeMember = (memberId: string) => {
    const supId = user?.id || 'SUP';
    const ids = loadTeamIds(supId).filter(id => id !== memberId);
    saveTeamIds(supId, ids);
    setTeamMembers(prev => prev.filter(m => m.id !== memberId));
  };

  const availableCandidates = allTeleops
    .filter(u => !teamMembers.some(m => m.id === u.id))
    .filter(u => (
      (u.fullName || '').toLowerCase().includes(addSearch.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(addSearch.toLowerCase()) ||
      (u.id || '').toLowerCase().includes(addSearch.toLowerCase())
    ));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Mon équipe</h2>
          <p className="text-muted-foreground">
            Gérez les membres de votre équipe et leurs accès
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" />
          Ajouter un membre
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher un membre..."
            className="w-full pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent"></div>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[250px]">Nom</TableHead>
                <TableHead className="w-[250px]">Email</TableHead>
                <TableHead className="w-[120px]">ID</TableHead>
                <TableHead className="w-[120px]">Rôle</TableHead>
                <TableHead className="w-[120px]">Statut</TableHead>
                <TableHead className="w-[180px]">Dernière connexion</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMembers.length > 0 ? (
                filteredMembers.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {getInitials(member.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{member.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>{member.id}</TableCell>
                    <TableCell>{member.role}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${getStatusColor(member.status)}`}></span>
                        <Badge variant={member.status === 'active' ? 'default' : member.status === 'inactive' ? 'destructive' : 'outline'}>
                          {member.status === 'active' ? 'Actif' : member.status === 'inactive' ? 'Inactif' : 'En attente'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>{formatLastLogin(member.lastLogin)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => removeMember(member.id)}>Retirer</Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    Aucun résultat trouvé pour "{searchTerm}"
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialog: Ajouter un membre */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un membre</DialogTitle>
            <DialogDescription>Sélectionnez un téléopérateur à ajouter à votre équipe.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher (nom, email, ID)"
                className="pl-8"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
              />
            </div>
            <div className="max-h-[50vh] overflow-auto border rounded-md divide-y">
              {availableCandidates.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">Aucun candidat</div>
              ) : availableCandidates.map((c) => (
                <div key={c.id} className="p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{c.fullName}</div>
                    <div className="text-xs text-muted-foreground">{c.email} • {c.id}</div>
                  </div>
                  <Button size="sm" onClick={() => addMember(c.id)}>Ajouter</Button>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
