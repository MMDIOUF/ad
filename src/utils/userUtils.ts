/**
 * Utilitaires pour la gestion des utilisateurs
 */

/**
 * Génère une adresse email Ipsos à partir d'un nom complet
 * @param fullName - Nom complet de l'utilisateur
 * @returns Adresse email au format Prenom.Nom@ipsos.com
 */
export function generateIpsosEmail(fullName: string): string {
  if (!fullName) return '';
  return fullName.replace(/\s+/g, '.') + '@ipsos.com';
}

/**
 * Génère un mot de passe temporaire aléatoire
 * @returns Mot de passe temporaire
 */
export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const specialChars = '!@#$%^&*()';
  let result = '';
  
  // 6 caractères alphanumériques
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  // 2 caractères spéciaux
  for (let i = 0; i < 2; i++) {
    result += specialChars.charAt(Math.floor(Math.random() * specialChars.length));
  }
  
  return result;
}

/**
 * Divise un nom complet en prénom et nom
 * @param fullName - Nom complet
 * @returns Objet contenant le prénom et le nom
 */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  if (!fullName) return { firstName: '', lastName: '' };
  
  const nameParts = fullName.split(' ');
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ') || '';
  
  return { firstName, lastName };
}

/**
 * Traduit un rôle technique en libellé français
 * @param role - Identifiant technique du rôle
 * @returns Libellé français du rôle
 */
export function translateRole(role: string): string {
  switch (role) {
    case 'Super Admin':
      return 'Super Administrateur';
    case 'Admin':
      return 'Administrateur';
    case 'Superviseur':
      return 'Superviseur';
    case 'Quality Control':
      return 'Contrôle Qualité';
    case 'Téléopérateur':
      return 'Téléopérateur';
    default:
      return role || 'Non défini';
  }
}

/**
 * Récupère un nom administrateur à partir de son ID
 * @param adminId - ID de l'administrateur
 * @returns Nom complet de l'administrateur ou l'ID s'il n'est pas trouvé
 */
export function getAdminNameById(adminId?: string): string {
  if (!adminId) return 'Administrateur';
  
  switch (adminId) {
    case 'AMN':
      return 'Arnaud Moisan';
    case 'DTE':
      return 'Désirée Tiemtore';
    case 'GDF':
      return 'Georgette Angela Diouf';
    case 'NCE':
      return 'Ndeye Fatou Cissé';
    default:
      return adminId;
  }
}
