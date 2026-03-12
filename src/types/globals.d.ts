// Déclaration des fonctions globales pour l'enregistrement des logs de connexion
interface Window {
  recordLoginActivity?: (userId: string, userName: string, userRole: string) => any;
  recordLogoutActivity?: (userId: string, userName: string, userRole: string) => any;
}
