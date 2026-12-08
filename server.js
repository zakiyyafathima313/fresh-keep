// FreshKeep backend with a real SQL database (SQLite). Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path');
let DatabaseSync;
try { ({ DatabaseSync } = require('node:sqlite')); }
catch (e) { console.log('\nYour Node.js is too old for SQLite. Install the newest LTS from https://nodejs.org (Node 22.5 or newer) and run again.\n'); process.exit(1); }
const PORT = process.env.PORT || 3000;
const db = new DatabaseSync(process.env.DB_PATH || path.join(__dirname, 'freshkeep.db'));
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

// upgrade older databases: add delivery/payment columns to orders if missing
for (const [c, ty] of [['dName','TEXT'],['dPhone','TEXT'],['dAddress','TEXT'],['dPin','TEXT'],['payment','TEXT'],['payStatus','TEXT']])
  if (!db.prepare('PRAGMA table_info(orders)').all().some(x => x.name === c)) db.exec(`ALTER TABLE orders ADD COLUMN ${c} ${ty}`);
// allowed columns per table (everything except id)
const COLS = {};
for (const t of ['users', 'items', 'orders', 'pantry'])
  COLS[t] = db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name).filter(n => n !== 'id');

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', ...CORS }); res.end(JSON.stringify(obj)); };
const clean = r => { const o = {}; for (const k in r) if (r[k] !== null) o[k] = r[k]; return o; };
const getRow = (t, id) => { const r = db.prepare(`SELECT * FROM ${t} WHERE id = ?`).get(id); return r ? clean(r) : null; };
function upsert(t, id, d) {
  const cols = COLS[t];
  db.prepare(`INSERT OR REPLACE INTO ${t} (id, ${cols.join(',')}) VALUES (?, ${cols.map(() => '?').join(',')})`)
    .run(id, ...cols.map(c => d[c] === undefined ? null : d[c]));
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  const url = new URL(req.url, 'http://x');
  const m = url.pathname.match(/^\/api\/([a-z]+)(?:\/([\w-]+))?$/);
  if (!m) {
    const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json' };
    let f = path.join(__dirname, 'public', path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[\/\\])+/, ''));
    if (!f.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(__dirname, 'public', 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    return res.end(fs.readFileSync(f));
  }
  const [, t, id] = m;
  if (!COLS[t]) return send(res, 404, { error: 'unknown table' });
  try {
    if (req.method === 'GET') return send(res, 200, id ? getRow(t, id) : db.prepare(`SELECT * FROM ${t}`).all().map(clean));
    if (req.method === 'DELETE' && id) { db.prepare(`DELETE FROM ${t} WHERE id = ?`).run(id); return send(res, 200, { ok: true }); }
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const d = JSON.parse(body || '{}');
        if (!id) return send(res, 400, { error: 'id required' });
        if (req.method === 'PUT') upsert(t, id, d);
        else if (req.method === 'PATCH') upsert(t, id, { ...(getRow(t, id) || {}), ...d });
        else return send(res, 405, { error: 'method' });
        send(res, 200, { ok: true });
      } catch (e) { send(res, 400, { error: String(e.message || e) }); }
    });
  } catch (e) { send(res, 500, { error: String(e.message || e) }); }
}).listen(PORT, () => console.log('FreshKeep running at http://localhost:' + PORT + '  (database: freshkeep.db)'));
