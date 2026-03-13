import { useState, useEffect } from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { CalendarIcon, LayoutList } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import activityLogService from "@/services/activityLogService";
import { useAuth } from "@/contexts/AuthContext";

type ActivityLog = any;

export function CalendarView() {
  const { user } = useAuth();
  const role = (user?.role || '') as string;
  const isAdmin = role === 'Super Admin' || role === 'Admin';
  const [activeTab, setActiveTab] = useState<string>("calendar");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  
  // Charger les logs réels (DB)
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const l = await activityLogService.getAll();
      if (mounted) {
        setLogs(l as any);
        filterLogsByDate(new Date(), l as any);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);
  
  // Filtrer les logs par date sélectionnée
  const filterLogsByDate = (date: Date, logsToFilter = logs) => {
    const selectedDateStr = format(date, 'yyyy-MM-dd');
    
    const filtered = logsToFilter.filter(log => {
      const logDateStr = format(new Date(log.timestamp), 'yyyy-MM-dd');
      const matchDate = logDateStr === selectedDateStr;
      const matchUser = isAdmin ? true : (user?.id ? log.userId === user.id : true);
      return matchDate && matchUser;
    });
    
    setFilteredLogs(filtered);
  };
  
  // Gérer le changement de date
  const handleDateChange = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      filterLogsByDate(date);
    }
  };
  
  // Formater l'heure d'un log
  const formatTime = (date: string | Date) => {
    return format(new Date(date), 'HH:mm:ss');
  };
  
  // Formater la date complète
  const formatFullDate = (date: Date) => {
    return format(new Date(date), 'EEEE dd MMMM yyyy', { locale: fr });
  };

  return (
    <div className="space-y-4 p-4 w-full">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Calendrier et Journal des Connexions</h2>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-auto">
          <TabsList>
            <TabsTrigger value="calendar">
              <CalendarIcon className="h-4 w-4 mr-2" />
              Calendrier
            </TabsTrigger>
            <TabsTrigger value="journal">
              <LayoutList className="h-4 w-4 mr-2" />
              Journal
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      <div className="flex flex-col md:flex-row gap-4">
        {/* Calendrier - toujours visible pour sélectionner la date */}
        <div className="w-full md:w-auto">
          <div className="bg-card border rounded-lg p-4">
            <h3 className="text-lg font-medium mb-4">Sélectionner une date</h3>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleDateChange}
              className="rounded-md border"
              locale={fr}
            />
            <div className="mt-4 text-center text-sm text-muted-foreground">
              Date sélectionnée: <span className="font-medium">{formatFullDate(selectedDate)}</span>
            </div>
          </div>
        </div>
        
        {/* Contenu principal */}
        <div className="flex-1">
          <TabsContent value="calendar" className="mt-0">
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-lg font-medium mb-4">Vue Calendrier</h3>
              <p className="text-muted-foreground">
                La vue calendrier sera implémentée ici avec les événements du jour sélectionné.
                Actuellement, la fonctionnalité principale est la consultation des journaux de connexion.
              </p>
              <div className="mt-6">
                <Button variant="outline" onClick={() => setActiveTab("journal")}>
                  <LayoutList className="h-4 w-4 mr-2" />
                  Voir les journaux de connexion
                </Button>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="journal" className="mt-0">
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-lg font-medium mb-4">
                Journal des Connexions - {formatFullDate(selectedDate)}
              </h3>
              
              {filteredLogs.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Utilisateur</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Heure</TableHead>
                      <TableHead>Appareil</TableHead>
                      <TableHead>Adresse IP</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map(log => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">{log.userName}</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            log.action === 'login' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {log.action === 'login' ? 'Connexion' : 'Déconnexion'}
                          </span>
                        </TableCell>
                        <TableCell>{formatTime(log.timestamp)}</TableCell>
                        <TableCell>{log.deviceInfo || 'N/A'}</TableCell>
                        <TableCell>{log.ipAddress || 'N/A'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  Aucun journal de connexion trouvé pour cette date.
                </div>
              )}
            </div>
          </TabsContent>
        </div>
      </div>
    </div>
  );
}

export default CalendarView;
