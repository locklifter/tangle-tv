// Keeps everyone's results in a folder on the server (DATA_DIR), so that a cleared browser or a new phone loses nothing.
// One small file for each device's player, and one for the parties, which every screen in the house shares.
const fs = require('fs'), path = require('path'), Shop = require('./shop.js');
const KINDS = ['solo', 'daily', 'party', 'pass', 'match', 'table', 'coop'], MAX_FILES = 300, MAX_KEPT = 4000, MAX_ONE = 6000;
// today: the day in the house, as YYYY-MM-DD. The container's own clock is in UTC, where the day ends in the evening.
const houseDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: process.env.TANGLE_ZONE || 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
module.exports = (dir, today = houseDay) => {
  if (!dir) return null;
  try { fs.mkdirSync(dir, { recursive: true }); fs.accessSync(dir, fs.constants.W_OK); } catch (e) { console.error(`Results are not kept: ${dir} cannot be written (${e.code}).`); return null; }
  const open = new Map(), waiting = new Set(); let timer = null;
  const file = id => path.join(dir, id === '' ? 'parties.json' : `player-${id}.json`);
  const names = () => fs.readdirSync(dir).filter(f => /^player-[a-z0-9]{4,12}\.json$/.test(f)).map(f => f.slice(7, -5));
  const known = new Set(names());
  function box(id) {
    let b = open.get(id); if (b) return b;
    b = { who: {}, at: 0, records: {} };
    try { b = { ...b, ...JSON.parse(fs.readFileSync(file(id), 'utf8')) }; }
    catch (e) { if (e.code !== 'ENOENT') { try { fs.copyFileSync(file(id), file(id) + '.broken'); } catch {} console.error('Unreadable results put aside:', file(id)); } }
    open.set(id, b); return b;
  }
  // Written beside the old file and then put in its place, so a power cut never leaves half a file.
  function flush() {
    clearTimeout(timer); timer = null;
    for (const id of waiting) try { const f = file(id), fd = fs.openSync(f + '.new', 'w', 0o600); fs.writeSync(fd, JSON.stringify(open.get(id))); fs.fsyncSync(fd); fs.closeSync(fd); fs.renameSync(f + '.new', f); waiting.delete(id); } catch (e) { console.error('Results not written yet:', e.message); }
    if (waiting.size) timer = setTimeout(flush, 30000).unref();
  }
  const later = id => { waiting.add(id); timer ??= setTimeout(flush, 1000); };
  const fine = r => r && typeof r === 'object' && !Array.isArray(r) && typeof r.id === 'string' && /^[\w-]{1,80}$/.test(r.id) && !/^__/.test(r.id) && KINDS.includes(r.kind) && Number.isFinite(r.t) && JSON.stringify(r).length <= MAX_ONE;
  // pid: whose rounds these are, or nothing for the parties of the house.
  function put(b, r, pid) {
    if (Object.hasOwn(b.records, r.id)) return false;
    b.records[r.id] = r; const ids = Object.keys(b.records); let gone = null;
    if (ids.length > MAX_KEPT) { const old = ids.sort((x, y) => b.records[x].t - b.records[y].t)[0]; gone = b.records[old]; delete b.records[old]; }
    if (pid) { earn(b, r, gone, pid); if (r.kind === 'daily') fresh = true; }
    return gone !== r;
  }
  // The buttons for the shop are added up as the rounds arrive, never from the kept rounds, because old ones are let go.
  // from: the time of the latest round let go. A phone may send such a round again, so nothing up to then counts any more.
  function earn(b, r, gone, pid) {
    const n = r.t > (b.purse?.from || 0) && gone !== r ? Shop.of(r, pid) : 0;
    if (n) (b.purse ||= Shop.fresh()).earned += n;
    if (gone?.t >= Shop.opens) { b.purse ||= Shop.fresh(); b.purse.from = Math.max(b.purse.from || 0, gone.t); }
  }
  const purse = id => { payDays(); const { earned, bought, days } = known.has(id) && box(id).purse || Shop.fresh(); return { earned, bought, days: Object.fromEntries(Object.entries(days || {}).filter(x => x[1].n).sort().slice(-6)) }; };
  // The daily puzzles that are over pay every player of the household once, by place. days remembers what was paid,
  // so nothing is paid twice. A round that arrives late is paid by its own place and changes nobody else's.
  let paidTo = '', fresh = true;
  function payDays() {
    const now = today(); if (paidTo === now && !fresh) return;
    const games = new Map();
    for (const pid of known) { const k = key(box(pid).who.name); if (k) for (const r of Object.values(box(pid).records)) {
      if (r.kind !== 'daily' || !Array.isArray(r.w) || !r.w.length || (r.by && r.by !== pid) || !/^\d{4}-\d\d-\d\d$/.test(r.day) || r.day < Shop.daily.from || r.day >= now) continue;
      const g = r.day + (r.lang === 'fr' ? ' fr' : ' en'), at = games.get(g) || games.set(g, new Map()).get(g), s = points(r), p = at.get(k) || { pids: new Set(), score: -1 };
      p.pids.add(pid); if (s > p.score) Object.assign(p, { score: s, pid }); at.set(k, p);
    } }
    for (const [g, at] of games) for (const p of at.values()) {
      if ([...p.pids].some(x => box(x).purse?.days?.[g])) continue;
      const b = box(p.pid), place = 1 + [...at.values()].filter(o => o.score > p.score).length, n = Shop.forPlace(place, at.size);
      b.purse ||= Shop.fresh(); (b.purse.days ||= {})[g] = { place, of: at.size, n }; b.purse.earned += n; later(p.pid);
    }
    paidTo = now; fresh = false;
  }
  const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e<>]/g, '').trim().slice(0, 14);
  // A phone with an older version sends a hat, glasses and something for the neck only: its spool and thread stay as they were.
  const lookOf = (look, was) => { const l = look.slice(0, 5).map(x => x | 0); return l.length < 5 && was?.length > l.length ? [...l, ...was.slice(l.length)] : l; };
  /* ---------- The household ---------- */
  const points = r => r.rules === 2 ? r.score || 0 : r.w.reduce((s, x) => s + (x[2] === 1 ? 0 : Math.max(0, String(x[0]).length - 2)), 0); // as the game counts them now
  const key = s => String(s || '').trim().toLowerCase(), listOf = id => Object.values(box(id).records).filter(r => Array.isArray(r.w));
  // Two devices of the same person, known by the name, count as one player.
  function family(id, since, day, lang) {
    const by = new Map(), daily = [], before = [], eve = Date.parse(day + 'T12:00:00Z'), last = eve ? new Date(eve - 864e5).toISOString().slice(0, 10) : '', lately = new Set();
    for (const pid of known) {
      const b = box(pid), k = key(b.who.name); if (!k) continue;
      let p = by.get(k); if (!p) by.set(k, p = { name: b.who.name, cat: b.who.cat || 0, look: b.who.look || [], at: 0, rounds: 0, words: 0, best: 0, most: 0, longest: '', lang: 'en', week: 0, weekRounds: 0, weekWords: 0, quest: {} });
      if (b.at >= p.at) Object.assign(p, { name: b.who.name, cat: b.who.cat || 0, look: b.who.look || [], at: b.at });
      for (const r of listOf(pid)) {
        const s = points(r); p.rounds++; p.words += r.w.length; p.best = Math.max(p.best, s); p.most = Math.max(p.most, r.w.length);
        if (r.t >= since) { p.week += s; p.weekRounds++; p.weekWords += r.w.length; }
        for (const [w] of r.w) if (String(w).length > p.longest.length) { p.longest = String(w); p.lang = r.lang === 'fr' ? 'fr' : 'en'; }
        if (r.quest && r.stars) p.quest[r.quest] = Math.max(p.quest[r.quest] || 0, r.stars);
        if (r.t > Date.now() - 7 * 864e5) lately.add(k);
        const list = r.kind !== 'daily' || (r.lang === 'fr' ? 'fr' : 'en') !== lang ? null : r.day === day ? daily : r.day === last ? before : null;
        if (list && !list.some(d => key(d.name) === k)) list.push({ name: b.who.name, cat: b.who.cat || 0, look: b.who.look || [], score: s, words: r.w.map(x => x[0]) });
      }
    }
    // The scores and words of today's puzzle are only for those who have played it.
    // The TV belongs to nobody: it shows them when everyone who played something in the last seven days has done the puzzle.
    const mine = known.has(id) ? key(box(id).who.name) : '', done = k => daily.some(d => key(d.name) === k), open = mine ? done(mine) : daily.length > 0 && [...lately].every(done);
    const who = d => ({ name: d.name, cat: d.cat, look: d.look }), most = (a, b) => b.score - a.score;
    // Until then the order says nothing about the scores either. Yesterday's puzzle is over: everybody may see it.
    return { players: [...by.values()].filter(p => p.rounds).map(p => ({ ...p, lately: lately.has(key(p.name)) })), daily: open ? daily.sort(most) : daily.map(who).sort((a, b) => a.name.localeCompare(b.name)), open, before: before.sort(most).map(d => ({ ...who(d), score: d.score })) };
  }
  return {
    flush, family,
    // Everything a device should know: its own rounds and the parties of the house.
    read(id) { return { records: [...(known.has(id) ? Object.values(box(id).records) : []), ...Object.values(box('').records)], who: known.has(id) ? box(id).who : null, purse: purse(id) }; },
    purse,
    save(id, who, records) {
      if (!Array.isArray(records) || records.length > 200) return false;
      const good = records.filter(fine), house = r => r.kind === 'table' || r.kind === 'coop', own = good.filter(r => !house(r)), name = clean(who?.name);
      let n = 0; for (const r of good) if (house(r) && put(box(''), r)) n++;
      if (n) later('');
      if (own.length || known.has(id)) {
        if (!known.has(id)) { if (known.size >= MAX_FILES) return false; known.add(id); }
        const b = box(id), next = { name: name || b.who.name || '', cat: Number.isInteger(who?.cat) && who.cat >= 0 && who.cat < 64 ? who.cat : b.who.cat ?? 0, look: Array.isArray(who?.look) ? lookOf(who.look, b.who.look) : b.who.look || [] };
        let m = 0; for (const r of own) if (put(b, r, id)) m++;
        if (m || JSON.stringify(next) !== JSON.stringify(b.who)) { b.who = next; b.at = Date.now(); later(id); }
      }
      return true;
    },
    // Written at once, so that a purchase is not lost with the power.
    buy(id, what, price) {
      if (!known.has(id)) return 'poor';
      const b = box(id), p = b.purse || Shop.fresh(), had = Object.hasOwn(p.bought, what), why = Shop.buy(p, what, price);
      if (!why && !had) { b.purse = p; waiting.add(id); flush(); }
      return why;
    },
    // For a new phone: who has played here.
    players: () => [...known].map(id => { const b = box(id), all = Object.values(b.records); return { pid: id, ...b.who, rounds: all.filter(r => r.w).length, at: b.at }; }).filter(p => p.name && p.rounds).sort((a, b) => b.at - a.at).slice(0, 60),
  };
};
