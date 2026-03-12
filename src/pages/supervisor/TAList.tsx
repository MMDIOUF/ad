import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Filter, MoreHorizontal, UserPlus, Download, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import mockSupervisorTAService from "@/services/api/mockSupervisorTAService";
import { useEffect, useMemo, useState } from "react";
import taGroupService, { TAType } from "@/services/api/taGroupService";

const statusVariant = (status: string) => {
  switch ((status || '').toLowerCase()) {
    case 'actif':
      return 'bg-green-100 text-green-800';
    case 'en congé':
      return 'bg-blue-100 text-blue-800';
    case 'inactif':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const TAList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const supervisorId = user?.id || '';
  const [assigned, setAssigned] = useState<any[]>([]);
  const [available, setAvailable] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedTaId, setSelectedTaId] = useState<string>('');
  const [taTypes, setTaTypes] = useState<Record<string, TAType | undefined>>({});

  const refresh = async () => {
    if (!supervisorId) return;
    const list = await mockSupervisorTAService.getAssignedTAs(supervisorId);
    const avail = await mockSupervisorTAService.getAvailableTAs(supervisorId);
    setAssigned(list);
    setAvailable(avail);
  };

  useEffect(() => {
    refresh();
    // Load TA types
    setTaTypes(taGroupService.all());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supervisorId]);

  // Rafraîchissement temps-réel quand la liste des utilisateurs change
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key === 'mock_users_v1') {
        refresh();
      }
      if (e.key === 'ta_group_type_v1') {
        setTaTypes(taGroupService.all());
      }
    };
    window.addEventListener('storage', onStorage);

    let bc: BroadcastChannel | null = null;
    try {
      if ((window as any).BroadcastChannel) {
        bc = new BroadcastChannel('users_channel_v1');
        bc.onmessage = () => refresh();
      }
    } catch {}

    return () => {
      window.removeEventListener('storage', onStorage);
      try { bc && (bc.onmessage = null, bc.close()); } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supervisorId]);

  const filteredAssigned = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assigned;
    return assigned.filter((u) =>
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.id || '').toLowerCase().includes(q)
    );
  }, [assigned, search]);

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-3 min-w-0">
        <h1 className="text-2xl font-bold">Liste des TA sous ma charge</h1>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            variant="outline" 
            className="bg-white"
          >
            <Download className="h-4 w-4 mr-2" />
            Exporter
          </Button>
          <Button 
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => navigate('/supervisor/requests')}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Nouveau TA
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 min-w-0">
            <CardTitle>TA assignés</CardTitle>
            <div className="mt-4 md:mt-0 flex flex-wrap gap-2 items-center">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher un TA..."
                  className="pl-8 w-full md:w-[200px] lg:w-[300px]"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2">
                <select
                  className="h-10 w-[240px] sm:w-[260px] rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedTaId}
                  onChange={(e) => setSelectedTaId(e.target.value)}
                >
                  <option value="">Sélectionner un TA disponible</option>
                  {available.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.id})
                    </option>
                  ))}
                </select>
                <Button
                  disabled={!selectedTaId || !supervisorId}
                  onClick={async () => {
                    await mockSupervisorTAService.assignTA(supervisorId, selectedTaId);
                    setSelectedTaId('');
                    await refresh();
                  }}
                >
                  Assigner
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredAssigned.length === 0 ? (
            <div className="text-center text-muted-foreground py-6">
              Aucun TA assigné. Utilisez le sélecteur pour ajouter un TA.
            </div>
          ) : (
            <>
            <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200">
              <Table className="min-w-full divide-y divide-gray-200">
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</TableHead>
                    <TableHead className="hidden md:table-cell px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type projet</TableHead>
                    <TableHead className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssigned.map((ta) => (
                    <TableRow key={ta.id} className="hover:bg-muted/50">
                      <TableCell className="px-4 py-3 font-medium">{ta.fullName}</TableCell>
                      <TableCell className="hidden md:table-cell px-4 py-3 text-muted-foreground">{ta.email}</TableCell>
                      <TableCell className="px-4 py-3">{ta.id}</TableCell>
                      <TableCell className="px-4 py-3">
                        <Badge className={statusVariant('Actif')}>Actif</Badge>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <Select value={(taTypes[ta.id] || '__none__') as any} onValueChange={(v) => {
                          const next = v === '__none__' ? undefined : (v as TAType);
                          taGroupService.setTAType(ta.id, next);
                          setTaTypes(taGroupService.all());
                        }}>
                          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Non défini" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">Non défini</SelectItem>
                            <SelectItem value="CATI">CATI</SelectItem>
                            <SelectItem value="F2F">Face to Face</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 px-2"
                          onClick={async () => {
                            await mockSupervisorTAService.unassignTA(supervisorId, ta.id);
                            await refresh();
                          }}
                          title="Retirer"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Vue cartes mobile */}
            <div className="md:hidden space-y-3 mt-4">
              {filteredAssigned.map((ta) => (
                <div key={ta.id} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-medium text-slate-900">{ta.fullName}</div>
                      <div className="text-xs text-slate-500">{ta.id}</div>
                    </div>
                    <Badge className={statusVariant('Actif')}>Actif</Badge>
                  </div>
                  <div className="text-sm text-slate-500">
                    {ta.role} · {ta.email}
                  </div>
                  <div className="mt-3 flex flex-col gap-2">
                    <Select value={(taTypes[ta.id] || '__none__') as any} onValueChange={(v) => {
                      const next = v === '__none__' ? undefined : (v as TAType);
                      taGroupService.setTAType(ta.id, next);
                      setTaTypes(taGroupService.all());
                    }}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="Type projet" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Non défini</SelectItem>
                        <SelectItem value="CATI">CATI</SelectItem>
                        <SelectItem value="F2F">Face to Face</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={async () => {
                          await mockSupervisorTAService.unassignTA(supervisorId, ta.id);
                          await refresh();
                        }}
                      >
                        Retirer
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
export default TAList;
