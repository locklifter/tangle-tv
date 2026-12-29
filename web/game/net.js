// Two services the game needs, each with two back ends.
// Net: a room of devices that see each other's state. On claude.ai it is the artifact's room;
//      when the game runs from server.js it is that server.
// Store: finished rounds. Always kept in this browser, and in the person's private space on claude.ai too.
const Net = (() => {
  const server = window.TANGLE_SERVER;
  const pageUrl = () => server ? server.url : document.querySelector('meta[name=tangle-url]').content;
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);

  async function open(code, onPeers, onLost) {
    if (server) return openServer(code, onPeers, onLost);
    const room = window.claude && await wait(window.claude.use('room'), 15000);
    if (!room) return null;
    // Everyone with the page open shares one room, so each device says which party it is in.
    const set = patch => room.presence(patch).catch(() => {});
    const stop = room.onPeers(c => onPeers(c.peers.filter(p => p.presence.c === code).map(p => ({ peer: p.peer, me: p.sameTab, data: p.presence }))), onLost);
    set({ c: code, h: null, p: null });
    return { set, leave() { stop(); set({ c: null, h: null, p: null }); } };
  }

  function openServer(code, onPeers, onLost) {
    const peer = Math.random().toString(36).slice(2, 12), base = `api/room/${code}`;
    let mine = {}, closed = false, timer = null;
    const send = () => { timer = null; if (!closed) fetch(`${base}/state?peer=${peer}`, { method: 'POST', body: JSON.stringify(mine) }).catch(() => {}); };
    let events, joined = false, tries = 0;
    function listen() {
      if (closed) return;
      const line = events = new EventSource(`${base}/events?peer=${peer}`);
      line.onopen = () => { joined = true; tries = 0; send(); };
      line.onmessage = e => onPeers(JSON.parse(e.data).map(p => ({ ...p, me: p.peer === peer })));
      // The browser tries again by itself, but not when a proxy answers for a server that is restarting.
      line.onerror = () => { if (line.readyState !== 2 || closed) return; if (joined && tries++ < 20) setTimeout(listen, 1500); else onLost(); };
    }
    listen();
    return {
      set(patch) { mine = { ...mine, ...patch }; timer ??= setTimeout(send, 40); },
      leave() { closed = true; events.close(); },
    };
  }
  // The TV may have joined the Wi-Fi, or changed address, since the page was loaded. So ask again before a party.
  async function refresh() {
    if (!server?.tv || server.site) return;
    try { const m = (await (await fetch('index.html')).text()).match(/TANGLE_SERVER=\{url:"([^"]+)",tv:\w+,offline:(\w+)/); if (m) { server.url = m[1]; server.offline = m[2] === 'true'; } } catch {}
  }
  return { open, pageUrl, refresh, tv: !!server?.tv, offline: () => !!server?.offline, site: !!server?.site, needsAccount: !server };
})();

// The TV app shows the game from the website or from itself, and a browser keeps those two apart. So the app holds one copy for both.
const Kept = (() => {
  const app = window.TANGLE_SERVER?.tv && window.TangleApp?.keep ? window.TangleApp : null;
  if (!app) return null;
  try {
    const mine = Object.keys(localStorage).filter(k => k.startsWith('tangle.'));
    if (app.settled()) { mine.forEach(k => localStorage.removeItem(k)); for (const [k, v] of Object.entries(JSON.parse(app.kept()))) localStorage.setItem(k, v); }
    else { mine.forEach(k => app.keep(k, localStorage.getItem(k))); app.settle(); }
  } catch {}
  return app;
})();

const Local = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('tangle.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { const s = JSON.stringify(v); localStorage.setItem('tangle.' + k, s); Kept?.keep('tangle.' + k, s); } catch {} },
  del(k) { try { localStorage.removeItem('tangle.' + k); Kept?.keep('tangle.' + k, null); } catch {} },
};

const Store = (() => {
  const records = new Map(Local.get('records', []).map(r => [r.id, r])), saves = !!window.TANGLE_SERVER?.saves;
  let doc = null, state = saves ? 'waiting' : '', changed = () => {};
  const save = () => Local.set('records', [...records.values()].sort((a, b) => a.t - b.t).slice(-600));
  const push = r => { if (saves) soon(); return doc?.(r.id).set(r).catch(() => {}); };

  /* ---------- The home server's copy ---------- */
  // The server says what it has; whatever is missing on either side is sent over. A device that was away catches up later.
  const ask = async (path, body) => { const r = await fetch('api/saves' + path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw r.status; return r.json(); };
  let timer = null, busy = false, again = false;
  const soon = (ms = 300) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  async function sync() {
    if (busy) { again = true; return; }
    busy = true; clearTimeout(timer);
    try {
      const me = Local.get('me', null); if (!me) return;
      const there = await ask('?peer=' + me.pid), ids = new Set(there.records.map(r => r.id)); let n = 0;
      for (const r of there.records) if (!records.has(r.id)) { records.set(r.id, r); n++; }
      if (n) { records.forEach((r, id, m) => { if (!r.t) m.delete(id); }); save(); changed(); }
      const mine = [...records.values()].filter(r => !ids.has(r.id)), who = { name: me.name, cat: me.cat, look: me.look };
      for (let i = 0; i === 0 || i < mine.length; i += 100) await ask('?peer=' + me.pid, { who, records: mine.slice(i, i + 100) });
      state = 'saved';
    } catch { state = 'waiting'; timer = setTimeout(sync, 60000); }
    finally { busy = false; if (again) { again = false; soon(); } }
  }
  if (saves) { addEventListener('online', () => soon()); document.addEventListener('visibilitychange', () => { if (!document.hidden && state !== 'saved') soon(); }); }

  async function connect(told) {
    changed = told;
    if (saves) return sync();
    if (!window.claude) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const path = 'data/users/' + id, stored = new Set();
      const snap = await db.collection(path).limit(1000).get();
      snap.docs.forEach(d => { const r = d.data(); if (r?.id) { stored.add(r.id); records.set(r.id, r); } });
      doc = rid => db.doc(path + '/' + rid);
      for (const r of records.values()) if (!stored.has(r.id)) await push(r);
      save(); changed();
    } catch {}
  }
  function add(r) {
    r.id ||= 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    r.t ||= Date.now();
    if (records.has(r.id)) return r;
    records.set(r.id, r); save(); push(r);
    return r;
  }
  return { connect, add, sync, players: () => ask('/players'), other: pid => ask('?peer=' + pid), family: (since, day, lang) => ask(`/family?peer=${Local.get('me', {}).pid || ''}&since=${since}&day=${day}&lang=${lang}`), saves, get state() { return state; }, all: () => [...records.values()].sort((a, b) => a.t - b.t) };
})();
