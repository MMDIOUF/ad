import { useState, useEffect } from "react";
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, isToday } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronLeft, ChevronRight, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import activityLogService from "@/services/activityLogService";
import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// Types alignés avec activityLogService
type ConnectionLog = any; // Will be defined by actual data

export default function Calendar() {
  const { user } = useAuth();
  const role = (user?.role || '') as string;
  const isAdmin = role === 'Super Admin' || role === 'Admin';
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<'calendar' | 'journal'>('calendar');
  const [logs, setLogs] = useState<ConnectionLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ConnectionLog[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('all'); // 'all' ou ID de l'utilisateur
  
  // Charger les logs existants depuis le stockage local (DB)
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const initialLogs = await activityLogService.getAll();
      if (mounted) {
        setLogs(initialLogs as any);
        const defaultUser = isAdmin ? 'all' : (user?.id || 'all');
        setSelectedUser(defaultUser);
        filterLogs(new Date(), defaultUser, initialLogs as any);
      }
    };
    load();
    return () => { mounted = false; };
  }, [isAdmin, user?.id]);
  
  // Fonction combinée pour filtrer les logs par date et utilisateur
  const filterLogs = (date: Date, userId: string, logsToFilter = logs) => {
    const selectedDateStr = format(date, 'yyyy-MM-dd');
    
    const filtered = logsToFilter.filter(log => {
      const logDateStr = format(new Date(log.timestamp), 'yyyy-MM-dd');
      const dateMatches = logDateStr === selectedDateStr;
      const userMatches = userId === 'all' || log.userId === userId;
      return dateMatches && userMatches;
    });
    
    setFilteredLogs(filtered);
  };
  
  // Note: Les fonctions recordLogin et recordLogout sont disponibles pour être utilisées par le système d'authentification
  // Elles sont appelées automatiquement lors des connexions/déconnexions réelles
  
  // Mise à jour des filtres lorsque l'utilisateur ou la date change
  useEffect(() => {
    filterLogs(selectedDate, selectedUser);
  }, [selectedDate, selectedUser]);
  
  // Changement de l'utilisateur sélectionné pour le filtrage
  const handleUserFilterChange = (userId: string) => {
    setSelectedUser(userId);
  };
  
  // Exposer les fonctions d'enregistrement au système d'authentification réel (compatibilité)
  useEffect(() => {
    window.recordLoginActivity = async (userId: string, userName: string, userRole: string) => {
      await activityLogService.logLogin({ id: userId, fullName: userName, role: userRole });
      const updated = await activityLogService.getAll();
      setLogs(updated as any);
      filterLogs(selectedDate, selectedUser, updated as any);
    };
    window.recordLogoutActivity = async (userId: string, userName: string, userRole: string) => {
      await activityLogService.logLogout({ id: userId, fullName: userName, role: userRole });
      const updated = await activityLogService.getAll();
      setLogs(updated as any);
      filterLogs(selectedDate, selectedUser, updated as any);
    };
    
    return () => {
      // Nettoyage lors de la désinstallation du composant
      if (window.recordLoginActivity) delete window.recordLoginActivity;
      if (window.recordLogoutActivity) delete window.recordLogoutActivity;
    };
  }, []);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const nextMonth = () => {
    const newDate = addMonths(currentDate, 1);
    setCurrentDate(newDate);
  };
  
  const prevMonth = () => {
    const newDate = subMonths(currentDate, 1);
    setCurrentDate(newDate);
  };
  
  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
    filterLogs(new Date(), selectedUser);
  };
  
  const selectDate = (date: Date) => {
    setSelectedDate(date);
    filterLogs(date, selectedUser);
    setView('journal'); // ouvrir automatiquement le tableau pour la date choisie
  };
  
  const formatTime = (date: string | Date) => {
    return format(new Date(date), 'HH:mm:ss');
  };

  // Obtenir le premier jour de la semaine (lundi = 1, dimanche = 0)
  const getFirstDayOffset = () => {
    const firstDay = new Date(monthStart);
    // Adjust to make Monday day 0, Sunday day 6
    const dayOfWeek = firstDay.getDay() || 7;
    return dayOfWeek - 1;
  };

  return (
    <div className="space-y-4 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">Calendrier</h1>
          <Button variant="outline" size="sm" onClick={goToToday}>
            Aujourd'hui
          </Button>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-lg font-semibold">
              {format(currentDate, 'MMMM yyyy', { locale: fr })}
            </h2>
            <Button variant="outline" size="icon" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex gap-1">
            <Button 
              variant={view === 'calendar' ? 'default' : 'outline'}
              onClick={() => setView('calendar')}
            >
              Calendrier
            </Button>
            <Button 
              variant={view === 'journal' ? 'default' : 'outline'}
              onClick={() => setView('journal')}
            >
              <LayoutList className="h-4 w-4 mr-2" />
              Journal
            </Button>
          </div>
        </div>
      </div>
      
      {view === 'calendar' ? (
        <div className="bg-white rounded-lg border shadow-sm">
          <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-t-lg">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day) => (
              <div key={day} className="bg-white p-2 text-center text-sm font-medium">
                {day}
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-px bg-gray-200 min-h-[60vh]">
            {/* Jours vides au début */}
            {Array.from({ length: getFirstDayOffset() }).map((_, index) => (
              <div key={`empty-${index}`} className="min-h-24 bg-white" />
            ))}
            
            {/* Jours du mois */}
            {monthDays.map((day) => {
              const isSelected = isSameDay(day, selectedDate);
              const isCurrentMonth = isSameMonth(day, currentDate);
              const isTodayDate = isToday(day);
              
              return (
                <div 
                  key={day.toString()}
                  onClick={() => selectDate(day)}
                  className={`min-h-28 md:min-h-32 p-1 bg-white border border-gray-50 cursor-pointer transition-all duration-200 hover:bg-primary/5 ${
                    isSelected ? 'ring-2 ring-primary' : ''
                  } ${
                    isTodayDate ? 'bg-primary/5' : ''
                  } ${
                    !isCurrentMonth ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-sm font-medium rounded-full w-6 h-6 flex items-center justify-center transition-colors ${
                      isSelected 
                        ? 'bg-primary text-primary-foreground'
                        : isTodayDate 
                          ? 'bg-primary text-primary-foreground' 
                          : 'hover:bg-primary/15'
                    }`}>
                      {format(day, 'd')}
                    </span>
                    {/* Indicateur si logs ce jour */}
                    {logs.some(log => isSameDay(new Date(log.timestamp), day)) && (
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500 mr-1"></span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border shadow p-4 sm:p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <h3 className="text-lg font-semibold">
              Journal des connexions - {format(selectedDate, 'EEEE d MMMM yyyy', { locale: fr })}
            </h3>
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Filtre par utilisateur:</span>
              <Select value={selectedUser} onValueChange={handleUserFilterChange}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="Tous les utilisateurs" />
                </SelectTrigger>
                <SelectContent>
                  {isAdmin && (<SelectItem value="all">Tous les utilisateurs</SelectItem>)}
                  {(activityLogService.getUsersFromLogsSync(logs) || [])
                    .filter(u => isAdmin ? true : u.id === (user?.id || ''))
                    .map(u => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {filteredLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Utilisateur</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Heure</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">{log.userName}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        log.action === 'login' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {log.action === 'login' ? 'Connexion' : 'Déconnexion'}
                      </span>
                    </TableCell>
                    <TableCell>{formatTime(log.timestamp)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-10 text-gray-500">
              {selectedUser === 'all' 
                ? 'Aucun journal de connexion trouvé pour cette date.' 
                : `Aucun journal de connexion trouvé pour cet utilisateur à cette date.`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
