import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { projectService } from '@/services/api/projectService';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { ROLES } from '@/config/roles';

const ProjectsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
  });

  useEffect(() => {
    // légère actualisation à l'ouverture
    refetch().catch(() => {});
  }, [refetch]);

  const canCreate = (() => {
    const r = (user?.role || '') as string;
    return [...ROLES.ADMIN, ...ROLES.SUPERVISOR, ...ROLES.CHEF_PROJET, ...ROLES.QUALITY_CONTROL].includes(r as any);
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projets</h1>
        {canCreate && (
          <Button onClick={() => navigate('/projects/new')}>Nouveau projet</Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Liste des projets</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-sm text-muted-foreground">Chargement…</div>
          ) : !data || data.length === 0 ? (
            <div className="text-sm text-muted-foreground">Aucun projet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.client || '—'}</TableCell>
                    <TableCell>{p.status}</TableCell>
                    <TableCell>
                      {p.startDate} {p.endDate ? `→ ${p.endDate}` : ''}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link to={`/projects/${p.id}`} className="text-blue-600 hover:underline">Ouvrir</Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectsPage;
