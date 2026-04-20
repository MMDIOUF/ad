import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, AlertTriangle, CheckCircle, Clock, Shield, Info, X, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNotifications } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Notification } from '@/services/api/notificationService';

// ---------------------------------------------------------------------------
// Icône selon le type de notification
// ---------------------------------------------------------------------------
function NotifIcon({ type }: { type: Notification['type'] }) {
  switch (type) {
    case 'quota_alert':
      return <AlertTriangle className="h-4 w-4 text-orange-500" />;
    case 'task_assigned':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'mission_deadline':
      return <Clock className="h-4 w-4 text-yellow-500" />;
    case 'validation_required':
      return <Shield className="h-4 w-4 text-blue-500" />;
    default:
      return <Info className="h-4 w-4 text-muted-foreground" />;
  }
}

// ---------------------------------------------------------------------------
// Un item de notification dans le popover
// ---------------------------------------------------------------------------
function NotifItem({
  notif,
  onRead,
}: {
  notif: Notification;
  onRead: (id: number) => void;
}) {
  const timeAgo = formatDistanceToNow(new Date(notif.createdAt), {
    addSuffix: true,
    locale: fr,
  });

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      transition={{ duration: 0.18 }}
      className={[
        'flex items-start gap-3 rounded-lg p-3 cursor-pointer transition-colors',
        notif.isRead
          ? 'hover:bg-muted/50'
          : 'bg-blue-50 dark:bg-blue-950/20 border-l-2 border-blue-500 hover:bg-blue-100 dark:hover:bg-blue-950/30',
      ].join(' ')}
      onClick={() => {
        if (!notif.isRead) onRead(notif.id);
        if (notif.link) window.location.href = notif.link;
      }}
    >
      <span className="mt-0.5 shrink-0">
        <NotifIcon type={notif.type} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{notif.title}</p>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{notif.message}</p>
        <p className="text-[10px] text-muted-foreground/70 mt-1">{timeAgo}</p>
      </div>
      {!notif.isRead && (
        <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-500 shrink-0 animate-pulse" />
      )}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Composant principal NotificationBell
// ---------------------------------------------------------------------------
export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading } = useNotifications();

  const preview = notifications.slice(0, 10);
  const hasBounce = unreadCount > 5;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full h-9 w-9"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} notification${unreadCount > 1 ? 's' : ''} non lue${unreadCount > 1 ? 's' : ''}`
              : 'Notifications — aucune nouvelle'
          }
        >
          <Bell className="h-5 w-5" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span
                key="badge"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className={[
                  'absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center',
                  'rounded-full bg-red-500 text-[9px] font-bold text-white',
                  hasBounce ? 'animate-bounce' : 'animate-pulse',
                ].join(' ')}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-80 p-0 shadow-xl rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-muted-foreground" />
            <span className="font-semibold text-sm">Notifications</span>
            {unreadCount > 0 && (
              <span className="text-xs bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 rounded-full px-1.5 py-0.5">
                {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
              onClick={() => markAllAsRead()}
            >
              <CheckCheck className="h-3 w-3" />
              Tout lire
            </Button>
          )}
        </div>

        {/* Liste */}
        <ScrollArea className="h-[360px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              Chargement…
            </div>
          ) : preview.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
              <Bell className="h-8 w-8 opacity-30" />
              <p className="text-sm">Aucune notification</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              <AnimatePresence initial={false}>
                {preview.map((n) => (
                  <NotifItem key={n.id} notif={n} onRead={markAsRead} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t px-4 py-2">
          <Link
            to="/notifications"
            className="text-xs text-primary hover:underline font-medium flex items-center gap-1"
          >
            Voir toutes les notifications →
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default NotificationBell;
