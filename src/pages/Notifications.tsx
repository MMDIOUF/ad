import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  AlertTriangle,
  CheckCircle,
  Clock,
  Shield,
  Info,
  Trash2,
  CheckCheck,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotifications } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Notification } from '@/services/api/notificationService';

// ---------------------------------------------------------------------------
// Icône selon le type
// ---------------------------------------------------------------------------
function NotifIcon({ type }: { type: Notification['type'] }) {
  switch (type) {
    case 'quota_alert':
      return <AlertTriangle className="h-5 w-5 text-orange-500" />;
    case 'task_assigned':
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    case 'mission_deadline':
      return <Clock className="h-5 w-5 text-yellow-500" />;
    case 'validation_required':
      return <Shield className="h-5 w-5 text-blue-500" />;
    default:
      return <Info className="h-5 w-5 text-muted-foreground" />;
  }
}

const TYPE_LABELS: Record<string, string> = {
  quota_alert: 'Alerte quota',
  task_assigned: 'Tâche assignée',
  mission_deadline: 'Échéance mission',
  validation_required: 'Validation requise',
  system: 'Système',
};

const FILTER_OPTIONS = [
  { value: 'all', label: 'Toutes' },
  { value: 'unread', label: 'Non lues' },
  { value: 'quota_alert', label: 'Alertes quota' },
  { value: 'task_assigned', label: 'Tâches' },
  { value: 'mission_deadline', label: 'Échéances' },
  { value: 'validation_required', label: 'Validations' },
  { value: 'system', label: 'Système' },
];

const PAGE_SIZE = 20;

// ---------------------------------------------------------------------------
// Page Notifications
// ---------------------------------------------------------------------------
const Notifications = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification, isLoading } =
    useNotifications();

  const [filter, setFilter] = useState<string>('all');
  const [page, setPage] = useState(0);

  // Filtrage
  const filtered = notifications.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.isRead;
    return n.type === filter;
  });

  // Pagination
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 space-y-4">
      {/* En-tête */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Notifications</h1>
            <p className="text-xs text-muted-foreground">
              {unreadCount} non lue{unreadCount !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={unreadCount === 0}
          onClick={() => markAllAsRead()}
          className="gap-1.5"
        >
          <CheckCheck className="h-4 w-4" />
          Tout marquer comme lu
        </Button>
      </div>

      {/* Filtres */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => { setFilter(opt.value); setPage(0); }}
            className={[
              'text-xs px-3 py-1.5 rounded-full border transition-colors',
              filter === opt.value
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
            ].join(' ')}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Liste */}
      <ScrollArea className="h-[calc(100vh-220px)]">
        <div className="space-y-2 pr-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
              Chargement…
            </div>
          ) : paged.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <Bell className="h-10 w-10 opacity-20" />
              <p className="text-sm">Aucune notification</p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {paged.map((n) => (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.18 }}
                  className={[
                    'flex items-start gap-3 rounded-xl border p-4 transition-colors',
                    n.isRead
                      ? 'bg-card'
                      : 'bg-blue-50 dark:bg-blue-950/20 border-l-4 border-l-blue-500',
                  ].join(' ')}
                >
                  {/* Icône */}
                  <span className="mt-0.5 shrink-0">
                    <NotifIcon type={n.type} />
                  </span>

                  {/* Contenu */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{n.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {TYPE_LABELS[n.type] ?? n.type}
                        </p>
                      </div>
                      <p className="text-[11px] text-muted-foreground/70 whitespace-nowrap shrink-0">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr })}
                      </p>
                    </div>
                    <p className="text-sm text-foreground/90 mt-1.5 whitespace-pre-wrap break-words">
                      {n.message}
                    </p>
                    {n.link && (
                      <a
                        href={n.link}
                        className="text-xs text-primary hover:underline mt-1 inline-block"
                      >
                        Voir le détail →
                      </a>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1 shrink-0">
                    {!n.isRead && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        title="Marquer comme lu"
                        onClick={() => markAsRead(n.id)}
                      >
                        <CheckCircle className="h-4 w-4 text-blue-500" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-red-500"
                      title="Supprimer"
                      onClick={() => deleteNotification(n.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </ScrollArea>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Précédent
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          >
            Suivant
          </Button>
        </div>
      )}
    </div>
  );
};

export default Notifications;
