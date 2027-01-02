#!/usr/bin/env node
// Runs Tangle on your own network, with no accounts and nothing to install but Node.
//   node server.js          then open the printed address on the TV's computer.
// PORT changes the port. PUBLIC_URL sets the address in the QR code when the game is hosted online. Behind a proxy that
// handles https, also set TRUST_PROXY=1, so that the limits below count visitors and not the proxy.
// DATA_DIR is a folder where everyone's results are kept. Without it they stay on each device only.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const port = Number(process.env.PORT) || 4646;
const lan = Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address);
const home = lan.find(a => a.startsWith('192.168.')) || lan.find(a => a.startsWith('10.')) || lan[0] || 'localhost';
const url = (process.env.PUBLIC_URL || `http://${home}:${port}`).replace(/\/$/, '') + '/';
const types = { 'index.html': 'text/html', 'lilita.woff2': 'font/woff2', 'nunito.woff2': 'font/woff2', 'words.txt': 'text/plain', 'common.txt': 'text/plain', 'words.fr.txt': 'text/plain', 'common.fr.txt': 'text/plain' };
const joined = require('./join.js')(__dirname), read = f => f in joined.files ? Buffer.from(joined.files[f]) : fs.readFileSync(path.join(__dirname, f));
const inside = ['server.js', 'saves.js', 'join.js', 'sw.js', ...joined.parts]; // never sent under their own name
const pictures = fs.readdirSync(__dirname).filter(f => f.endsWith('.webp'));
for (const f of [...Object.keys(joined.files), ...fs.readdirSync(__dirname)].filter(f => /\.(js|css)$/.test(f) && !inside.includes(f))) types[f] = f.endsWith('.js') ? 'text/javascript' : 'text/css';
for (const f of pictures) types[f] = 'image/webp';
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.mp3'))) types[f] = 'audio/mpeg';
for (const f of fs.readdirSync(__dirname).filter(f => /^def-[a-z-]+\.json$/.test(f))) types[f] = 'application/json'; // the meanings of the words
types['def-licences.txt'] = 'text/plain'; types['shouts-licences.txt'] = 'text/plain';
types['icon-192.png'] = types['icon-512.png'] = types['icon-mask.png'] = types['icon-apple.png'] = 'image/png';
types.tv = 'text/html';
const saves = require('./saves.js')(process.env.DATA_DIR, process.env.TANGLE_DAY ? () => process.env.TANGLE_DAY : undefined);
const keeps = saves && { saves: true, ...(process.env.TANGLE_SHOP_OPENS && { opens: Number(process.env.TANGLE_SHOP_OPENS) }) }; // TANGLE_SHOP_OPENS moves the opening of the shop, for tests
const files = {}, marks = {};
const hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
// The version of the game. Every page tells it, so that a party notices a phone that still runs an older one.
const v = hash(Object.keys(types).filter(f => /\.(js|css)$|^index/.test(f)).sort().map(f => hash(read(f))).join()).slice(0, 8);
// The parts that a page only runs when a screen needs them (see `part` in reveal.js): the scripts that index.html does not name.
const parts = Object.keys(types).filter(f => f.endsWith('.js') && !joined.parts.includes(f) && !joined.files['index.html'].includes(`src="${f}"`) && !['pwa.js', 'sw.js', 'pieces.js', 'pixi.min.js'].includes(f));
// What makes the game an app that can be installed. Browsers only allow it over https (or on the same computer).
const head = `<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon-apple.png"><link rel="icon" type="image/png" href="icon-192.png"><meta name="theme-color" content="#8fd3b6"><meta name="apple-mobile-web-app-title" content="Tangle"><script src="pwa.js" defer></script>`;
// The TV app shows this page on the TV and drives it with its remote.
let tvPage = joined.files['index.html'].replace('<!--server-->', () => `<link rel="icon" type="image/png" href="icon-192.png"><script>window.TANGLE_SERVER=${JSON.stringify({ url, v, tv: true, site: true, parts, ...keeps })}</script>`).replace('width=device-width,initial-scale=1', 'width=1280');
for (const f of Object.keys(types).filter(f => f !== 'tv')) {
  let body = read(f);
  if (f === 'index.html') body = Buffer.from(String(body).replace('<!--server-->', () => `<script>window.TANGLE_SERVER=${JSON.stringify({ url, v, parts, ...keeps })}</script>${head}`));
  if (f === 'index.html') files.tv = zlib.gzipSync(tvPage = Buffer.from(tvPage), { level: 9 }), marks.tv = hash(tvPage);
  files[f] = types[f] === 'application/json' ? null : /^text/.test(types[f]) ? zlib.gzipSync(body, { level: 9 }) : body; marks[f] = hash(body); // meanings are packed when first asked for
}
{
  const add = (f, type, text) => { types[f] = type; files[f] = zlib.gzipSync(text); marks[f] = hash(text); };
  add('app.webmanifest', 'application/manifest+json', JSON.stringify({
    id: '/', name: 'Tangle', short_name: 'Tangle', description: 'Un jeu de mots à jouer seul ou en groupe. A word game to play alone or together.', start_url: './', scope: './', display: 'standalone', background_color: '#cfe9dd', theme_color: '#8fd3b6', categories: ['games'],
    icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  }));
  // The list of files and their contents' marks goes in the service worker, so any change makes a new version of it.
  const list = Object.fromEntries(Object.keys(files).filter(f => f !== 'app.webmanifest' && f !== 'tv').map(f => [f === 'index.html' ? './' : f, marks[f]]));
  add('sw.js', 'text/javascript', fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8').replace('{/*files*/}', () => JSON.stringify(list)));
}

const version = hash(JSON.stringify(marks)); // changes with any file of the game
const rooms = new Map(); // code -> Map(peer -> { data, res, gone })
const MAX_ROOMS = 200, MAX_PEERS = 20, MAX_STATE = 4096;
// Limits for each address, wide enough for a house full of players behind one address.
const MAX_OPEN = 60, RATE = 80, BURST = 400, visitors = new Map(); // address -> { open, left, t }
const from = req => (process.env.TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress || '';
function visitor(req) {
  const a = from(req), now = Date.now(); let v = visitors.get(a);
  if (!v) visitors.set(a, v = { open: 0, left: BURST, t: now });
  v.left = Math.min(BURST, v.left + (now - v.t) / 1000 * RATE); v.t = now;
  return v;
}
setInterval(() => { for (const [a, v] of visitors) if (!v.open && Date.now() - v.t > 60000) visitors.delete(a); }, 60000).unref();
function tell(room) {
  if (room.timer) return;
  room.timer = setTimeout(() => {
    room.timer = null;
    const msg = `data: ${JSON.stringify([...room.peers].map(([peer, p]) => ({ peer, data: p.data })))}\n\n`;
    for (const p of room.peers.values()) if (p.res) p.res.writableLength > 1e6 ? p.res.destroy() : p.res.write(msg); // a phone that stopped listening is let go
  }, 30);
}
function seat(code, peer) {
  let room = rooms.get(code);
  if (!room) { if (rooms.size >= MAX_ROOMS) return null; rooms.set(code, room = { peers: new Map(), names: new Map(), timer: null }); }
  if (!room.peers.has(peer)) { if (room.peers.size >= MAX_PEERS) return null; room.peers.set(peer, { data: {}, res: null, gone: null }); }
  return room;
}
function drop(code, room, peer) {
  room.peers.delete(peer);
  if (room.peers.size) tell(room); else rooms.delete(code);
}

const app = http.createServer((req, res) => {
  let u; try { u = new URL(req.url, 'http://x'); } catch { return res.writeHead(400).end(); }
  res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer'); res.setHeader('content-security-policy', "frame-ancestors 'none'");
  if (u.pathname === '/health') return res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
  if (u.pathname === '/tv') return res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('tangle-tv ' + version); // the TV app asks this first
  // The one clock that the TV and the phones agree on (see Net.tune).
  if (u.pathname === '/api/time' && req.method === 'GET') {
    const v = visitor(req); if (v.left < 1) return res.writeHead(429, { 'retry-after': '2' }).end(); v.left--;
    return res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end(String(Date.now()));
  }
  // The parties a phone can join: those with a screen that is still there.
  if (u.pathname === '/api/rooms' && req.method === 'GET') {
    const v = visitor(req); if (v.left < 1) return res.writeHead(429, { 'retry-after': '2' }).end(); v.left--;
    const list = []; for (const [code, room] of rooms) { const h = [...room.peers.values()].find(p => p.res && p.data?.h && typeof p.data.h === 'object')?.data.h; if (h) list.push({ code, phase: String(h.phase || ''), round: h.round | 0, rounds: h.rounds | 0, coop: h.coop === true, players: (Array.isArray(h.seats) ? h.seats : []).slice(0, 8).map((id, i) => ({ pid: String(id), name: (room.names.get(String(id)) ?? '').slice(0, 14), cat: h.cats?.[i] | 0 })) }); }
    return res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(list.slice(0, 12)));
  }
  const api = u.pathname.match(/^\/api\/room\/([a-z]{4})\/(events|state)$/), peer = u.searchParams.get('peer') || '';
  if (api && /^[a-z0-9]{4,12}$/.test(peer)) {
    const code = api[1], v = visitor(req);
    if (v.left < 1) return res.writeHead(429, { 'retry-after': '2' }).end();
    v.left--;
    if (api[2] === 'events' && req.method === 'GET') {
      const room = v.open < MAX_OPEN && seat(code, peer);
      if (!room) return res.writeHead(503).end();
      const p = room.peers.get(peer);
      clearTimeout(p.gone); p.res?.end(); p.res = res;
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
      res.write('retry: 1000\n\n');
      v.open++;
      const beat = setInterval(() => res.write(':\n\n'), 20000);
      res.on('close', () => { v.open--; clearInterval(beat); if (p.res === res) { p.res = null; p.gone = setTimeout(drop, 4000, code, room, peer); } });
      return tell(room);
    }
    if (api[2] === 'state' && req.method === 'POST') {
      let body = '', tooBig = false;
      req.setEncoding('utf8');
      req.on('data', d => { if (body.length + d.length > MAX_STATE) tooBig = true; else body += d; });
      req.on('end', () => {
        const room = rooms.get(code), p = room?.peers.get(peer);
        let data; try { data = JSON.parse(body); } catch {}
        if (tooBig || !p || !data || typeof data !== 'object') return res.writeHead(400).end();
        p.data = data; if (typeof data.p?.pid === 'string' && room.names.size < 60) room.names.set(data.p.pid.slice(0, 12), String(data.p.name ?? '')); tell(room); res.writeHead(204).end();
      });
      return;
    }
  }
  if (saves && u.pathname.startsWith('/api/saves')) {
    const v = visitor(req), json = (code, x) => { // a player's rounds are long, and a phone asks for them after each one, so they travel packed
      const body = JSON.stringify(x), head = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'accept-encoding' };
      if (body.length < 2000 || !/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return res.writeHead(code, head).end(body);
      zlib.gzip(body, { level: 4 }, (e, packed) => e ? res.writeHead(code, head).end(body) : res.writeHead(code, { ...head, 'content-encoding': 'gzip' }).end(packed));
    };
    if (v.left < 5) return res.writeHead(429, { 'retry-after': '2' }).end();
    v.left -= 5;
    if (u.pathname === '/api/saves/players' && req.method === 'GET') return json(200, saves.players());
    if (u.pathname === '/api/saves/family' && req.method === 'GET') return json(200, saves.family(peer, Number(u.searchParams.get('since')) || 0, String(u.searchParams.get('day')), u.searchParams.get('lang') === 'fr' ? 'fr' : 'en'));
    const buying = u.pathname === '/api/saves/buy';
    if ((u.pathname !== '/api/saves' && !buying) || !/^[a-z0-9]{4,12}$/.test(peer)) return json(400, {});
    if (req.method === 'GET' && !buying) return json(200, saves.read(peer));
    // Another website cannot send this type without asking first, and it is not answered.
    if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return json(400, {});
    const parts = []; let size = 0;
    req.on('data', d => { if ((size += d.length) <= 1.5e6) parts.push(d); });
    req.on('end', () => { let b; try { b = JSON.parse(Buffer.concat(parts)); } catch {} if (size > 1.5e6 || !b || !saves.save(peer, b.who, b.records)) return json(400, {});
      const why = buying ? saves.buy(peer, String(b.item), b.price) : ''; json(200, { purse: saves.purse(peer), ...(buying && { why }) }); });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { allow: 'GET, HEAD' }).end();
  let f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1);
  if (f === 'index.html') { res.setHeader('vary', 'User-Agent'); if (/TangleTV/.test(req.headers['user-agent'])) f = 'tv'; }
  if (!Object.hasOwn(files, f)) return res.writeHead(404).end('Not found');
  const picture = /webp|woff2|mpeg|png/.test(types[f]), text = !picture, etag = `"${marks[f]}"`, cache = picture ? 'max-age=3600' : 'no-cache';
  if (req.headers['if-none-match']?.includes(etag)) return res.writeHead(304, { etag, 'cache-control': cache }).end();
  files[f] ||= zlib.gzipSync(fs.readFileSync(path.join(__dirname, f)));
  res.writeHead(200, { 'content-type': types[f] + (text ? '; charset=utf-8' : ''), ...(text && { 'content-encoding': 'gzip' }), 'content-length': files[f].length, etag, 'cache-control': cache }).end(req.method === 'HEAD' ? undefined : files[f]);
});
app.listen(port, () => console.log(`Tangle is running.\n  On this computer:  http://localhost:${port}\n  On phones:         ${url}`));
for (const sign of ['SIGTERM', 'SIGINT']) process.on(sign, () => { saves?.flush(); process.exit(0); });
