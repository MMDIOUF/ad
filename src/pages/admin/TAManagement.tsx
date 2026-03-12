import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Search, Filter, MoreHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import mockUserService from "@/services/api/mockUserService";

const TAManagement = () => {
  const [taList, setTaList] = useState<Array<{ id: string; name: string; email: string; status: string }>>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const users = await mockUserService.getUsersByRole('Téléopérateur');
        if (!mounted) return;
        const mapped = (users as any[]).map(u => ({
          id: u.id,
          name: u.fullName || u.email || u.id,
          email: u.email,
          status: (u.status === 'inactive' ? 'Inactif' : 'Actif') as string,
        }));
        setTaList(mapped);
      } catch {
        setTaList([]);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return taList;
    return taList.filter(ta =>
      ta.name.toLowerCase().includes(q) ||
      (ta.email || '').toLowerCase().includes(q) ||
      (ta.id || '').toLowerCase().includes(q)
    );
  }, [taList, search]);

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">Gestion des TA</h1>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <PlusCircle className="mr-2 h-4 w-4" />
          Ajouter un TA
        </Button>
      </div>

      <Card className="shadow-card rounded-xl">
        <CardHeader>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle>Liste des TA</CardTitle>
            <div className="flex space-x-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher un TA..."
                  className="pl-8 w-[200px] lg:w-[300px]"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
            <CardContent>
          <div className="overflow-x-auto rounded-xl border border-gray-200">
          <Table className="min-w-full divide-y divide-gray-200">
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</TableHead>
                  <TableHead className="hidden sm:table-cell px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</TableHead>
                  <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</TableHead>
                  <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</TableHead>
                  <TableHead className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</TableHead>
                </TableRow>
              </TableHeader>
            <TableBody>
              {filtered.map((ta) => (
                <TableRow key={ta.id}>
                  <TableCell className="px-4 py-3 font-medium">{ta.name}</TableCell>
                  <TableCell className="hidden sm:table-cell px-4 py-3">{ta.email}</TableCell>
                  <TableCell className="px-4 py-3">{ta.id}</TableCell>
                  <TableCell className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      ta.status === 'Actif' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {ta.status}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TAManagement;
