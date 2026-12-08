// Shows everything stored in the database: node show.js
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(require('path').join(__dirname, 'freshkeep.db'));
for (const t of ['users', 'items', 'orders', 'pantry']) {
  const rows = db.prepare(`SELECT * FROM ${t}`).all();
  console.log('\n=== ' + t.toUpperCase() + ' (' + rows.length + ' rows) ===');
  if (rows.length) console.table(t === 'users' ? rows.map(({ ph, ...r }) => r) : rows);
}
