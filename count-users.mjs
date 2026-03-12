import('./server/lib/db/pool.js').then(m => 
  m.pool.query("SELECT role, COUNT(*) as count FROM users GROUP BY role ORDER BY count DESC")
    .then(r => {
      console.log("=== NOMBRE D'UTILISATEURS PAR RÔLE ===\n");
      let total = 0;
      r.rows.forEach(row => {
        console.log(`${row.role}: ${row.count}`);
        total += parseInt(row.count);
      });
      console.log(`\nTOTAL: ${total} utilisateurs`);
    })
    .catch(e => console.error(e))
);
