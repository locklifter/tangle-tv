// Keeps everyone's results in a folder on the server (DATA_DIR), so that a cleared browser or a new phone loses nothing.
// One small file for each device's player, and one for the parties, which every screen in the house shares.
const fs = require('fs'), path = require('path');
const KINDS = ['solo', 'daily', 'party', 'pass', 'match', 'table', 'coop'], MAX_FILES = 300, MAX_KEPT = 4000, MAX_ONE = 6000;
module.exports = dir => {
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
  function put(b, r) {
    if (Object.hasOwn(b.records, r.id)) return false;
    b.records[r.id] = r; const ids = Object.keys(b.records);
    if (ids.length > MAX_KEPT) delete b.records[ids.sort((x, y) => b.records[x].t - b.records[y].t)[0]];
    return true;
  }
  const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e<>]/g, '').trim().slice(0, 14);
  /* ---------- The household ---------- */
  const points = r => r.rules === 2 ? r.score || 0 : r.w.reduce((s, x) => s + (x[2] === 1 ? 0 : Math.max(0, String(x[0]).length - 2)), 0); // as the game counts them now
  const key = s => String(s || '').trim().toLowerCase(), listOf = id => Object.values(box(id).records).filter(r => Array.isArray(r.w));
  // Two devices of the same person, known by the name, count as one player.
  function family(id, since, day, lang) {
    const by = new Map(), daily = [];
    for (const pid of known) {
      const b = box(pid), k = key(b.who.name); if (!k) continue;
      let p = by.get(k); if (!p) by.set(k, p = { name: b.who.name, cat: b.who.cat || 0, look: b.who.look || [], at: 0, rounds: 0, words: 0, best: 0, most: 0, longest: '', lang: 'en', week: 0, weekRounds: 0, weekWords: 0, quest: {} });
      if (b.at >= p.at) Object.assign(p, { name: b.who.name, cat: b.who.cat || 0, look: b.who.look || [], at: b.at });
      for (const r of listOf(pid)) {
        const s = points(r); p.rounds++; p.words += r.w.length; p.best = Math.max(p.best, s); p.most = Math.max(p.most, r.w.length);
        if (r.t >= since) { p.week += s; p.weekRounds++; p.weekWords += r.w.length; }
        for (const [w] of r.w) if (String(w).length > p.longest.length) { p.longest = String(w); p.lang = r.lang === 'fr' ? 'fr' : 'en'; }
        if (r.quest && r.stars) p.quest[r.quest] = Math.max(p.quest[r.quest] || 0, r.stars);
        if (r.kind === 'daily' && r.day === day && (r.lang === 'fr' ? 'fr' : 'en') === lang && !daily.some(d => key(d.name) === k)) daily.push({ name: b.who.name, cat: b.who.cat || 0, look: b.who.look || [], score: s, words: r.w.map(x => x[0]) });
      }
    }
    // The scores and words of today's puzzle are only for those who have played it.
    const mine = known.has(id) ? key(box(id).who.name) : '', open = !!mine && daily.some(d => key(d.name) === mine);
    return { players: [...by.values()].filter(p => p.rounds), daily: daily.sort((a, b) => b.score - a.score).map(d => open ? d : { name: d.name, cat: d.cat, look: d.look }), open };
  }
  return {
    flush, family,
    // Everything a device should know: its own rounds and the parties of the house.
    read(id) { return { records: [...(known.has(id) ? Object.values(box(id).records) : []), ...Object.values(box('').records)], who: known.has(id) ? box(id).who : null }; },
    save(id, who, records) {
      if (!Array.isArray(records) || records.length > 200) return false;
      const good = records.filter(fine), house = r => r.kind === 'table' || r.kind === 'coop', own = good.filter(r => !house(r)), name = clean(who?.name);
      let n = 0; for (const r of good) if (house(r) && put(box(''), r)) n++;
      if (n) later('');
      if (own.length || known.has(id)) {
        if (!known.has(id)) { if (known.size >= MAX_FILES) return false; known.add(id); }
        const b = box(id), next = { name: name || b.who.name || '', cat: Number.isInteger(who?.cat) && who.cat >= 0 && who.cat < 64 ? who.cat : b.who.cat ?? 0, look: Array.isArray(who?.look) ? who.look.slice(0, 4).map(x => x | 0) : b.who.look || [] };
        let m = 0; for (const r of own) if (put(b, r)) m++;
        if (m || JSON.stringify(next) !== JSON.stringify(b.who)) { b.who = next; b.at = Date.now(); later(id); }
      }
      return true;
    },
    // For a new phone: who has played here.
    players: () => [...known].map(id => { const b = box(id), all = Object.values(b.records); return { pid: id, ...b.who, rounds: all.filter(r => r.w).length, at: b.at }; }).filter(p => p.name && p.rounds).sort((a, b) => b.at - a.at).slice(0, 60),
  };
};
