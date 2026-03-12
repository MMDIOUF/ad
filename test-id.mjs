import('./server/lib/db/pool.js').then(m => 
  m.pool.query("SELECT id, email, role FROM users WHERE id = '0002' OR id = 'AMN' OR id = 'SNE' OR id = 'ADMIN' LIMIT 5")
    .then(r => console.log(JSON.stringify(r.rows, null, 2)))
    .catch(e => console.error(e))
);
