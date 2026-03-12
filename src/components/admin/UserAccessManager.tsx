import { useEffect, useMemo, useState } from 'react';
import { userService } from '@/services/api/userService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';

interface RowUser {
  id: string;
  fullName: string;
  email?: string;
  role: string;
  status: 'active' | 'inactive' | 'pending';
}

function getAllowedType(userId: string): 'CATI' | 'F2F' {
  try {
    return ((localStorage.getItem(`allowed_type_${userId}`) || sessionStorage.getItem(`allowed_type_${userId}`)) as any) === 'F2F' ? 'F2F' : 'CATI';
  } catch { return 'CATI'; }
}

function setAllowedType(userId: string, v: 'CATI' | 'F2F') {
  try { localStorage.setItem(`allowed_type_${userId}`, v); } catch {}
}

const UserAccessManager = () => {
  const [users, setUsers] = useState<RowUser[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await userService.getUsers();
        if (!mounted) return;
        setUsers(list as any);
      } catch {
        setUsers([]);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const visible = useMemo(() => {
    return users.filter(u => {
      if (['Super Admin','Admin'].includes(u.role as any)) return false; // exclude admins
      if (filter !== 'all' && u.role !== filter) return false;
      if (search && !`${u.id} ${u.fullName} ${u.email || ''}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [users, filter, search]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gestion des accès par type de projet</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <Select value={filter} onValueChange={setFilter as any}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Filtrer par rôle" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous rôles</SelectItem>
              <SelectItem value="Téléopérateur">Téléopérateur</SelectItem>
              <SelectItem value="Superviseur">Superviseur</SelectItem>
              <SelectItem value="Chef de projet">Chef de projet</SelectItem>
              <SelectItem value="Quality Control">Quality Control</SelectItem>
            </SelectContent>
          </Select>
          <Input placeholder="Recherche (ID, nom, email)" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[110px]">ID</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Rôle</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Type autorisé</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(u => {
              const allowed = getAllowedType(u.id);
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-mono">{u.id}</TableCell>
                  <TableCell className="font-medium">{u.fullName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{u.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={u.status === 'active'}
                        onCheckedChange={async (v) => {
                          try {
                            const next = await userService.updateUserStatus(u.id, v ? 'active' : 'inactive');
                            setUsers(prev => prev.map(x => x.id === u.id ? ({ ...(x as any), status: next.status } as any) : x));
                          } catch (e: any) {
                            toast({ title: 'Erreur', description: e?.message || 'Impossible de changer le statut', variant: 'destructive' });
                          }
                        }}
                      />
                      <span className="text-xs text-muted-foreground">{u.status === 'active' ? 'Actif' : 'Inactif'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select value={allowed} onValueChange={(v: any) => setAllowedType(u.id, v)}>
                      <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CATI">CATI</SelectItem>
                        <SelectItem value="F2F">F2F</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        try {
                          const v = getAllowedType(u.id);
                          toast({ title: 'Accès mis à jour', description: `${u.fullName}: ${v}` });
                        } catch {}
                      }}
                    >
                      Enregistrer
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default UserAccessManager;
