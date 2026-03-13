import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { format } from "date-fns";
import { fr } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formate une date en format 24h (JJ/MM/AAAA HH:mm)
 */
export function formatDateTime(date: Date | string | number) {
  if (!date) return "";
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  return format(d, "dd/MM/yyyy HH:mm", { locale: fr });
}

