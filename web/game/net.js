// Two services the game needs, each with two back ends.
// Net: a room of devices that see each other's state. On claude.ai it is the artifact's room;
//      when the game runs from server.js it is that server.
// Store: finished rounds. Always kept in this browser, and in the person's private space on claude.ai too.
const Net = (() => {
  const server = window.TANGLE_SERVER;
  const pageUrl = () => server ? server.url : document.querySelector('meta[name=tangle-url]').content;
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);

  // How far the home server's clock is ahead of this device's, in ms, or null when nobody can tell. The TV and the phones all
  // compare themselves with that clock, so they can agree on the instant a round starts. The quickest of a few answers is the
  // most exact: at worst it is wrong by half the time it took. Never called during a count or a round, where the time must not jump.
  let off = null, tuning = false, tuned = 0, deaf = false;
  async function tune() {
    if (!server || deaf || tuning || Date.now() - tuned < (off === null ? 5000 : 120000)) return;
    tuning = true; let best = 1500, found = null;
    try {
      for (let i = 0; i < 7; i++) {
        const at = Date.now(), t = performance.now(), r = await wait(fetch('api/time', { cache: 'no-store' }), 2000); if (!r) continue;
        const took = performance.now() - t, text = r.ok ? await r.text() : '';
        if (r.status === 404 || r.ok && !/^\d{13}$/.test(text)) { deaf = true; break; } // a TV app that hosts the party itself may be too old to know
        if (r.ok && took < best) { best = took; found = Math.round(+text - at - took / 2); }
        await new Promise(ok => setTimeout(ok, 60));
      }
    } catch {}
    if (found !== null) off = found;
    tuned = Date.now(); tuning = false;
  }

  async function open(code, onPeers, onLost) {
    deaf = false; tune();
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
    let mine = {}, closed = false, timer = null, events, joined = false, tries = 0; // nothing can be told before the server has given this device its place
    const again = () => { if (!closed) timer ??= setTimeout(send, 1000); }; // the newest state is what counts, so only that is sent again
    const send = () => { timer = null; if (!closed && joined) fetch(`${base}/state?peer=${peer}`, { method: 'POST', body: JSON.stringify(mine) }).then(r => { if (!r.ok) again(); }, again); };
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
  // The parties open in the house, or null where nobody can tell.
  async function parties() { if (!server || server.tv) return null; try { const r = await fetch('api/rooms'); const l = r.ok ? await r.json() : null; return Array.isArray(l) ? l.filter(p => /^[a-z]{4}$/.test(p?.code)) : null; } catch { return null; } }
  return { open, tune, get off() { return off; }, pageUrl, refresh, parties, tv: !!server?.tv, offline: () => !!server?.offline, site: !!server?.site, needsAccount: !server };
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
  // The latest rounds are kept here, and any the home server does not have yet.
  const save = () => { const all = [...records.values()].sort((a, b) => a.t - b.t); Local.set('records', all.filter((r, i) => i >= all.length - 600 || purse().owed[r.id])); };

  /* ---------- The purse for the shop (see shop.js) ----------
     earned and bought are a running total. With a home server they are what it said last, and owed holds the buttons of the
     rounds it has not received yet. known: the server has answered for this player. */
  let paid = () => {}, away = false;
  const pidNow = () => Local.get('me', {}).pid || '';
  function purse() {
    const p = Local.get('purse', null), pid = pidNow();
    return p && p.pid === pid && p.bought ? p : { pid, ...Shop.fresh(), owed: {}, known: !saves };
  }
  function earn(r) {
    const p = purse(), n = Shop.of(r, p.pid); if (!n) return;
    if (saves) p.owed[r.id] = n; else p.earned += n;
    Local.set('purse', p); paid();
  }
  // there: the server's purse for pid. got: tells whether the server has a round.
  function settle(pid, there, got) {
    const p = purse(); if (!there?.bought || p.pid !== pid) return;
    const now = { pid, earned: there.earned, bought: there.bought, days: there.days || {}, owed: Object.fromEntries(Object.entries(p.owed).filter(([id]) => !got(id))), known: true };
    if (JSON.stringify(now) === JSON.stringify(p)) return;
    Local.set('purse', now); paid();
  }
  const balance = () => { const p = purse(); return { left: Shop.left(p) + Object.values(p.owed).reduce((s, n) => s + n, 0), bought: p.bought, days: p.days || {}, known: p.known, away }; };
  // Returns why it could not be bought: 'away' when the home server does not answer, or what shop.js says. '' when it was.
  async function buy(id) {
    const price = Shop.item(id)?.price, p = purse();
    if (!saves) { const why = Shop.buy(p, id, price); if (!why) { Local.set('purse', p); paid(); } return why; }
    // The rounds it does not have yet go along, so that their buttons can be spent.
    for (let i = 0; busy; i++) { if (i > 150) { away = true; paid(); return 'away'; } await new Promise(f => setTimeout(f, 50)); } // one exchange at a time, so that an older answer never comes last
    busy = true;
    try {
      const me = Local.get('me', {}), mine = Object.keys(p.owed).map(k => records.get(k)).filter(Boolean).slice(0, 150), sent = new Set(mine.map(r => r.id));
      const a = await ask('/buy?peer=' + p.pid, { who: whoIs(me), records: mine, item: id, price }, 12000);
      away = false; settle(p.pid, a.purse, k => sent.has(k)); return a.why ?? 'away';
    } catch { away = true; paid(); return 'away'; }
    finally { busy = false; if (again) { again = false; soon(); } }
  }
  const push = r => { if (saves) soon(); return doc?.(r.id).set(r).catch(() => {}); };

  /* ---------- The home server's copy ---------- */
  // The server says what it has; whatever is missing on either side is sent over. A device that was away catches up later.
  const ask = async (path, body, ms = 30000) => { const r = await fetch('api/saves' + path, { signal: AbortSignal.timeout?.(ms), ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) }); if (!r.ok) throw r.status; return r.json(); };
  let timer = null, busy = false, again = false;
  const whoIs = me => ({ name: me.name, cat: me.cat, look: me.look });
  const soon = (ms = 300) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  async function sync() {
    if (busy) { again = true; return; }
    busy = true; clearTimeout(timer);
    try {
      const me = Local.get('me', null); if (!me) return;
      const there = await ask('?peer=' + me.pid), ids = new Set(there.records.map(r => r.id)); let n = 0; away = false;
      settle(me.pid, there.purse, id => ids.has(id) || !records.has(id));
      for (const r of there.records) if (!records.has(r.id)) { records.set(r.id, r); n++; }
      if (n) { records.forEach((r, id, m) => { if (!r.t) m.delete(id); }); save(); changed(); }
      const mine = [...records.values()].filter(r => !ids.has(r.id)), who = whoIs(me);
      for (let i = 0; i === 0 || i < mine.length; i += 100) { const part = mine.slice(i, i + 100), sent = new Set(part.map(r => r.id)), a = await ask('?peer=' + me.pid, { who, records: part }); settle(me.pid, a.purse, id => sent.has(id)); }
      state = 'saved';
    } catch { state = 'waiting'; if (!away) { away = true; paid(); } timer = setTimeout(sync, 60000); }
    finally { busy = false; if (again) { again = false; soon(); } }
  }
  if (saves) { addEventListener('online', () => soon()); document.addEventListener('visibilitychange', () => { if (!document.hidden && state !== 'saved') soon(); }); }

  async function connect(told, purseTold) {
    changed = told; paid = purseTold;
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
    if (Array.isArray(r.w)) r.by ||= pidNow();
    records.set(r.id, r); earn(r); save(); push(r);
    return r;
  }
  return { connect, add, sync, balance, buy, players: () => ask('/players'), other: pid => ask('?peer=' + pid), family: (since, day, lang) => ask(`/family?peer=${Local.get('me', {}).pid || ''}&since=${since}&day=${day}&lang=${lang}`), saves, get state() { return state; }, all: () => [...records.values()].sort((a, b) => a.t - b.t) };
})();
