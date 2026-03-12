import('./server/lib/db/pool.js').then(m => 
  m.pool.query("SELECT id, email, full_name, role FROM users ORDER BY role, email")
    .then(r => {
      console.log("=== LISTE DES UTILISATEURS PAR RÔLE ===\n");
      
      const roles = {};
      r.rows.forEach(u => {
        if (!roles[u.role]) roles[u.role] = [];
        roles[u.role].push(u);
      });
      
      Object.keys(roles).forEach(role => {
        console.log(`\n📌 ${role} (mot de passe: ${getPasswordForRole(role)})`);
        console.log("─".repeat(60));
        roles[role].forEach(u => {
          console.log(`  • ${u.email} (ID: ${u.id})`);
        });
      });
      
      console.log("\n\n=== RÉSUMÉ MOTS DE PASSE ===");
      console.log("Admin / Super Admin → 1");
      console.log("Superviseur / QC    → 2");
      console.log("Téléopérateur       → 4");
    })
    .catch(e => console.error(e))
);

function getPasswordForRole(role) {
  const r = String(role).toLowerCase();
  if (r.includes('super admin') || r === 'admin') return '1';
  if (r.includes('superviseur') || r.includes('quality')) return '2';
  if (r.includes('téléopérateur') || r.includes('teleoperateur')) return '4';
  return '2';
}
