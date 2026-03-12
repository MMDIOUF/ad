import { format } from "date-fns";
import { fr } from "date-fns/locale";

/**
 * Formate une date ISO en format français lisible
 * @param dateString - Chaîne de date ISO ou undefined
 * @param fallback - Valeur à retourner si dateString est undefined (par défaut: "Jamais")
 * @returns Date formatée en français
 */
export function formatFrenchDate(dateString?: string, fallback: string = "Jamais"): string {
  if (!dateString) return fallback;
  
  try {
    const date = new Date(dateString);
    return format(date, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch (e) {
    console.error("Erreur de formatage de date:", e);
    return dateString;
  }
}

/**
 * Formate une date ISO en format court
 * @param dateString - Chaîne de date ISO ou undefined
 * @returns Date formatée en court (dd/MM/yyyy)
 */
export function formatShortDate(dateString?: string): string {
  if (!dateString) return "";
  
  try {
    const date = new Date(dateString);
    return format(date, "dd/MM/yyyy", { locale: fr });
  } catch (e) {
    return "";
  }
}

/**
 * Obtient une représentation relative de la date (il y a X temps)
 * @param dateString - Chaîne de date ISO
 * @returns Date relative en français
 */
export function getRelativeDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        return `Il y a ${diffMinutes} minute${diffMinutes > 1 ? 's' : ''}`;
      }
      return `Il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
    } else if (diffDays < 30) {
      return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
    } else {
      return format(date, "dd/MM/yyyy", { locale: fr });
    }
  } catch (e) {
    return dateString;
  }
}
