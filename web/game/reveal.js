// The count of a party word by word, the final climb and the crowning.
/* ---------- The table of a party ---------- */
function saveTable(kind, rows, id) {
  if (rows.length < 2) return;
  Store.add({ id, kind, players: rows.map(r => ({ name: r.name, ...(r.pid ? { pid: r.pid } : {}), total: r.total, place: Core.place(rows.map(x => x.total), r.total) })) });
}
// Fireworks of wool, more and bigger with every letter. They start at x, y and open behind everything else.
const wools = { 4: '#4fc78f', 5: '#43b4ea', 6: '#a17cf2' };
function fireworks(n, x, y, ease = 1, loud = ease, aside = false) {
  const N = Math.round([0, 0, 0, 0, 1, 2, 4, 6][n] * ease) || (n > 7 ? Math.round(9 * ease) : 0), W = innerWidth, H = innerHeight, unit = Math.min(W * .3, H * .22) * (n > 7 ? 1 : .55 + (n - 4) * .13);
  // One on each side in turn, the first ones near whoever found the word.
  const spots = [[.14, .24], [.86, .2], [.3, .1], [.7, .1], [.93, .42], [.07, .48], [.5, .07], [.68, .4], [.36, .4]], first = aside && n < 6 ? (x < W / 2 ? [[.29, .2], [.71, .14]] : [[.71, .2], [.29, .14]]) : n < 6 ? [[Math.max(.12, Math.min(.88, x / W - .1)), .22], [Math.max(.12, Math.min(.88, x / W + .14)), .14]] : spots;
  if (loud && !Fx.still.matches) Sound.play('fire', n, loud);
  for (let i = 0; i < N; i++) { const [a, b] = (first[i] || spots[i]), c = wools[n] || Art.wools[(i * 2) % Art.wools.length]; Fx.rocket(x, y, W * a, H * b, unit * (i % 3 === 2 ? .7 : 1), c, wools[n] ? (i % 2 ? '#fff6c4' : '#ffd84d') : Art.wools[(i * 2 + 3) % Art.wools.length], i * (n > 6 ? 90 : 130)); }
}

/* ---------- The big reveal ----------
   Words come up one at a time, and the steps of those who found them light up. There are three kinds:
   round: after each round its own points are counted, and its winner is given a sceptre.
   last: the end of the party. All the presents rise at one speed. They stop one after the other, from the lowest total up,
     until two are left. Then the drums roll, and who of those has won is only seen with the winner's name. A party of one
     round has its words told first, with the totals hidden.
   plain: for a player alone, everything is counted in the open.
   The show keeps its own state, so the screen can be redrawn in the middle (another language, a new name). */
const gain = (x, pid) => x[1].includes(pid) ? x[2] + (x[2] && x[4]?.includes(pid) ? Core.points(x[0]) : 0) : 0;
const times = (x, pid) => Math.round(gain(x, pid) / Core.points(x[0])); // 2 or 3 when it counts double or triple
// On the linen label of a phone's spool: a number, and a small picture that says what it counts.
const figOf = (n, what) => `<div role="img" aria-label="${plural(n, what)}"><b>${n}</b>${Art.icon(what === 'word' ? 'list' : 'star')}</div>`;
const sceptres = n => n ? `<span class="scs" role="img" aria-label="${plural(n, 'sceptre')}">${Array.from({ length: Math.min(n, 4) }, () => Art.sceptre(true)).join('')}</span>` : '';
let show = null;
let toldAt = 0;
function endShow() { document.body.classList.remove('counting'); if (show) { clearTimeout(show.timer); show = null; } }
// What a round adds to the reveal.
// Its last part names those for whom the word was golden: they get its plain points once more.
function logOf(t, ids, n, golden = () => false) {
  const by = new Map();
  t.players.forEach((p, i) => p.words.forEach(w => by.set(w, [...(by.get(w) || []), ids[i]])));
  return [...by].map(([w, who]) => { const au = who.filter(id => golden(id, w)); return [w, who, t.value[w], n, ...(au.length ? [au] : [])]; });
}
// players: [{ pid, name, cat, total, got }], got being the sceptres they have. done runs when the winner is to be shown.
function startShow(players, log, l, done, { kind = 'plain', title, maps } = {}) {
  if (kind === 'round') players = players.map(p => ({ ...p, total: log.reduce((s, x) => s + gain(x, p.pid), 0) })); // a round is counted from zero
  const list = Core.revealOrder(log), pace = Core.revealPace(list.length).map((s, i) => s + [0, .15, .45, .8, 1.2][Math.max(0, Math.min(8, list[i][0].length) - 4)]), // the longer a word, the longer it stays
    secret = kind === 'last', sums = {}, counts = {}, top = Math.max(1, ...players.map(p => p.total));
  players.forEach(p => { counts[p.pid] = 0; sums[p.pid] = p.total - log.reduce((s, x) => s + gain(x, p.pid), 0); });
  const names = who => who.map(id => players.find(p => p.pid === id)?.name).filter(Boolean).map(esc).join(', ');
  const stopped = {}; let lift = .3, won = null; // for the last round: who has stopped, and how high the others are
  const height = pid => secret ? (stopped[pid]?.h ?? lift).toFixed(3) : (Math.max(0, sums[pid]) / top).toFixed(3), tower = pid => app.querySelector(`.tower[data-pid="${pid}"]`);
  const pts = x => Math.max(0, ...x[1].map(pid => gain(x, pid))); // what the word gave. In a secret round only the totals are hidden
  const chip = x => `<li class="${x[2] ? tone(x[0]) : 'dead'} ${gilt(x).length ? 'gilt' : ''}"><span>${word(x[0], l)}</span><b class="pt">${pts(x)}</b></li>`;
  // Under the word, only why it is worth more: who found it and for how much is told on the spools.
  const timed = x => Math.round(pts(x) / Core.points(x[0]));
  const got = x => { const m = timed(x), au = gilt(x).length, one = players.length > 1 && x[1].length === 1; return `<p class="got">${m > 1 ? `<span class="${m > 2 ? 'three' : ''}">${m === 2 && au ? T('Golden letter') : m === 3 && au && one ? T('Golden and unique word') : m === 2 && one ? T('Unique word') : ''} <b>×${m}</b></span>` : ''}</p>`; };
  // The board the word comes from, beside it, with the thread on its way through the letters. Words of several rounds each have theirs.
  const rounds = [...new Set(list.map(x => x[3]))].filter(n => maps?.[n]), pathOf = x => { const m = maps?.[x[3]]; return m && (m.gold >= 0 && Core.pathFor(m.letters, m.size, x[0], m.gold) || Core.pathFor(m.letters, m.size, x[0])); };
  // Which letters of a word as it is written lie on the golden tile. A Qu tile gives two, and œ stands for two.
  const gilt = x => { const m = maps?.[x[3]], path = m?.gold >= 0 && x[2] ? pathOf(x) : null, k = path ? path.indexOf(m.gold) : -1; if (k < 0) return []; const from = path.slice(0, k).reduce((n, i) => n + m.letters[i].length, 0), to = from + m.letters[m.gold].length; let at = 0; return [...Core.show(x[0], l)].flatMap((c, i) => { const a = at; at += /[œæ]/i.test(c) ? 2 : 1; return a < to && at > from ? [i] : []; }); };
  const chart = () => rounds.length && !won && !s.climb && !s.hush ? `<div class="chart" aria-hidden="true">${rounds.map(n => { const x = list[Math.max(0, s.i - 1)], on = x?.[3] === n; return `<div data-round="${n}" ${on ? '' : 'hidden'}>${board(maps[n].letters, maps[n].size, on && s.i ? pathOf(x) || [] : [], x && s.i ? tone(x[0]) : '', maps[n].gold)}</div>`; }).join('')}</div>` : '';
  const follow = (x, sec) => {
    const box = $('.chart'), path = pathOf(x); if (!box) return; box.querySelectorAll('[data-round]').forEach(e => { e.hidden = +e.dataset.round !== x[3]; });
    const svg = $(`[data-round="${x[3]}"] .board`, box), at = s.i; if (!svg || !path) return; svg.setAttribute('class', 'board ' + tone(x[0]));
    let n = sec < .5 || Fx.still.matches ? path.length : 1; const gap = Math.min(110, sec * 550 / path.length), go = () => { if (show !== s || s.i !== at || !svg.isConnected) return; trace(svg, path.slice(0, n), maps[x[3]].size); if (n++ < path.length) setTimeout(go, gap); }; go();
  };
  // How far the count has come: a ball of yarn rolls and leaves its thread behind. A button marks where the words of one player only begin. No numbers, for the suspense.
  const some = list.length || 1, shared = list.filter(x => x[1].length > 1).length, cut = shared / some, both = shared && shared < list.length;
  const floor = innerWidth > 760 && innerHeight > 500; // a wide screen has room for the thread on the floor, under the presents
  const reel = () => `<div class="reel ${floor ? 'floor' : ''} ${s.i > shared ? 'own' : ''}" style="--a:${cut};--p:${s.i / some}" aria-hidden="true"><div class="yline"><div class="run"><div><i></i><i></i></div></div>${both ? '<svg class="knob" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#ffd24a"/><circle cx="5" cy="5" r="3.9" fill="none" stroke="#c98f16" stroke-width=".5"/><g fill="#8a5a10"><circle cx="3.7" cy="3.7" r=".8"/><circle cx="6.3" cy="3.7" r=".8"/><circle cx="3.7" cy="6.3" r=".8"/><circle cx="6.3" cy="6.3" r=".8"/></g></svg>' : ''}<div class="roll"><i></i><i></i></div></div></div>`;
  const s = show = { i: 0, timer: 0, hush: false }; document.body.classList.add('counting'); gauge('count'); // the room holds still, so that the count runs smoothly
  const later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (show === s) f(); }, ms); };
  const tally = () => { const [n, ...rest] = plural(s.i, 'word').split(' '); return `<b>${n}</b> ${rest.join(' ')}`; }; // the words told so far, never how many are still to come
  const later2 = (ms, f) => { const at = s.i; setTimeout(() => { if (show === s && s.i === at) f(); }, ms); }; // something small during a word
  const kick = () => s.hush ? T('And the winner is…') : s.climb ? T('The final climb') : title?.() || T('The big reveal');
  const sum = pid => secret ? stopped[pid]?.total ?? '?' : sums[pid], under = pid => secret ? stopped[pid] ? T('Place {0}', stopped[pid].place) : '' : plural(counts[pid], 'word');
  const spoils = () => { const win = players.filter(p => won.includes(p.pid)), more = win.length === 1 && win[0].got; return won.length ? `${banner1(win.length > 1 ? win.length > 3 ? T('{0} winners this round', win.length) : T('{0} share the round', win.map(p => p.name).join(T(' and '))) : T('{0} wins the round', win[0].name))}<p class="crownline">${Art.sceptre()}<b>${win.length > 1 ? T('A sceptre each!') : more ? T('Sceptre number {0} for {1}!', more + 1, esc(win[0].name)) : T('A sceptre for {0}!', esc(win[0].name))}</b></p>` : `<h1 class="slam">${T('Nobody scored')}</h1>`; };
  s.html = () => `<div class="reveal ${s.hush ? 'hush' : ''} ${secret ? 'secret' : ''} ${won ? 'awarded' : ''} ${chart() ? 'charted' : ''}"><div class="spot ${chart() ? 'mapped' : ''} ${players.length > 4 ? 'crowded' : ''}">${chart()}<div class="told">${chart() && !floor ? reel() : ''}${won ? spoils() : `<p class="kick">${kick()}</p><div class="bigword"></div>`}</div><ul class="words trail">${won || s.climb ? '' : list.slice(Math.max(0, s.i - 9), Math.max(0, s.i - 1)).reverse().map(chip).join('')}</ul>${chart() ? `<p class="told-n">${tally()}</p>` : ''}</div>
    <div class="towers ${players.length > 4 ? 'many' : ''}" style="--k:${players.length}">${players.map(p => `<div class="tower ${p.cats ? 'team' : spoolOf(p.look)} ${won?.includes(p.pid) ? 'on' : ''}" data-pid="${p.pid}" style="--c:${p.color || Art.at(p.cat).scarf};--h:${height(p.pid)}"><div class="well"><div class="lift">${p.cats ? `<div class="pack">${p.cats.map(([c, wore, look]) => Art.cat(c, 'idle', wore, look)).join('')}</div>` : Art.cat(p.cat, 'idle', p.wore, p.look)}${won?.includes(p.pid) ? `<span class="held">${Art.sceptre()}</span>` : ''}<div class="block"><i class="tag"></i><span class="big sum">${sum(p.pid)}</span><b class="sewn" style="--n:${Math.max(4, [...p.name].length)}">${esc(p.name)}</b><span class="count-w">${under(p.pid)}</span>${sceptres((p.got || 0) + (won?.includes(p.pid) ? 1 : 0))}</div></div></div></div>`).join('')}</div>${floor && maps ? chart() ? reel() : '<div class="reel floor gone"></div>' : ''}
    <div class="row"><button class="btn line" data-act="skip" aria-label="${kind === 'round' ? won ? T('Go on') : T('Skip to the sceptre') : T('Skip to the winner')}">${kind === 'round' && won ? T('Go on') : T('Skip')}</button></div></div>`;
  const paint = pid => { const t = tower(pid); if (!t) return; t.style.setProperty('--h', height(pid)); $('.sum', t).textContent = sum(pid); $('.count-w', t).textContent = under(pid); };
  // Whoever found the word: their step lights up in their colour, with the points above their head.
  const unlight = () => { $('.towers')?.classList.remove('lit'); app.querySelectorAll('.tower.on').forEach(t => { t.classList.remove('on'); $('.bub', t)?.remove(); }); };
  // The thread of a word leaves its side and runs behind the companion down to the spool; golden when the word counts double or more.
  function spin(pid, twice) {
    const a = $('.bigword .chip'), b = $('.block', tower(pid)); if (!a || !b || Fx.still.matches || document.body.classList.contains('calm')) return;
    const w = a.getBoundingClientRect(), r = b.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.top + r.height * .1, side = x1 < w.left + w.width / 2 ? -1 : 1, x0 = side < 0 ? w.left - 6 : w.right + 6, y0 = w.top + w.height * .55, x2 = x1 + side * r.width * .3, p = `M${x0} ${y0}C${x0 + side * w.height * .7} ${y0 + (y1 - y0) * .2} ${x2 + side * r.width * .45} ${y0 + (y1 - y0) * .5} ${x2} ${y1}`, el = document.createElement('div');
    el.className = 'spun'; el.style.setProperty('--c', twice ? '#ffc42e' : getComputedStyle(tower(pid)).getPropertyValue('--c')); el.innerHTML = `<svg aria-hidden="true">${`<path pathLength="1" d="${p}"/>`.repeat(3)}</svg>`;
    $('.reveal').append(el); setTimeout(() => el.remove(), 680);
  }
  // The spool turns once: its label goes round the back and returns with the new number. Everything sewn on it keeps to the
  // round of the wood: the edge in front stays on the spool's side while the label narrows. Only moved, never drawn again.
  // The steps of the turn are worked out once: sizes read during a word would mean laying the page out again.
  const turns = {};
  const turnOf = (pid, t) => turns[pid + innerWidth] ||= (() => {
    const R = $('.block', t).offsetWidth * .415, hw = $('.tag', t).offsetWidth / 2, N = 20;
    return Array.from({ length: N + 1 }, (_, k) => {
      const u = k / N, e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, a = e * 2 * Math.PI, c = Math.cos(a), side = Math.sign(Math.sin(a)); // slow, fast, slow
      return { transform: `translateX(${(side * Math.max(0, R - hw * Math.max(0, c)) * Math.min(1, Math.abs(Math.sin(a)) * 1.6)).toFixed(1)}px) scaleX(${Math.max(.06, c).toFixed(3)})`, opacity: c > .06 ? 1 : 0 };
    });
  })();
  // The new numbers are sewn at once, with everything else a word changes, and wait under the old ones until these are behind the spool.
  function swap(pid, t, half) {
    const c = t.style.getPropertyValue('--c'), was = ['.sum', '.count-w'].map(q => { const e = $(q, t), all = [...e.querySelectorAll('canvas')]; return [e, all.at(-1)]; }); paint(pid);
    was.forEach(([e, old]) => { Sew.on(e, c, true); const now = $('canvas', e); if (!old || !now) return; now.style.visibility = 'hidden'; old.style.visibility = ''; e.prepend(old); setTimeout(() => { old.remove(); now.style.visibility = ''; }, half); });
  }
  function whirl(pid, sec) {
    const t = tower(pid), ms = 560, wait = 160; // a word has a second at least: the new number is there to read for a third of it
    if (!t || sec < .75 || Fx.still.matches || document.body.classList.contains('calm')) return 0;
    const frames = turnOf(pid, t); for (const e of $('.block', t).children) if (e.matches('.tag,.sum,.sewn,.count-w,.scs')) e.animate(frames, { duration: ms, delay: wait });
    return wait + ms / 2;
  }
  function step() {
    const x = list[s.i], last = list.length - s.i; if (!x) return later(900, after);
    const [w, who, worth] = x, only = players.length > 1 && who.length === 1, sec = pace[s.i], big = $('.bigword'), trail = $('.trail');
    if (s.i && trail) { trail.insertAdjacentHTML('afterbegin', chip(list[s.i - 1])); if (trail.children.length > 8) trail.lastChild.remove(); }
    s.i++;
    who.forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); follow(x, sec); const n = $('.told-n'); if (n) { n.innerHTML = tally(); Fx.anim(n.firstChild, [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 240 }); } $('.reel')?.style.setProperty('--p', s.i / some); $('.reel')?.classList.toggle('own', s.i > shared);
    if (both && s.i === shared + 1) { const k = $('.knob'); if (k) { const [a, b] = Fx.mid(k); Fx.anim(k, [{ transform: 'scale(2.2) rotate(180deg)' }, { transform: 'none' }], { duration: 500 }); Fx.burst(a, b, 12, ['#ffdf5e', '#fffaf0'], ['star'], .7); } Sound.play('sparkle'); }
    if (big) big.style.setProperty('--long', w.length), big.innerHTML = `${pop(Core.show(w, l).toUpperCase(), worth ? 'good' : 'lost', gilt(x))}${got(x)}<p class="sr">${names(who)}</p>`;
    app.querySelectorAll('.chart .board').forEach(b => b.classList.remove('struck')); // the golden letter shines in the word and on the board
    if (gilt(x).length) later2(260, () => { const b = $('.bigword .leaf'); if (!b) return; const [a, c] = Fx.mid(b); Fx.burst(a, c, 10, ['#ffdf5e', '#fff6c4', '#ffb800'], ['star'], .7); $(`[data-round="${x[3]}"] .board`)?.classList.add('struck'); Sound.play('sparkle'); });
    unlight(); $('.towers')?.classList.toggle('lit', sec > .45); // a quick list would flicker, so there the others stay bright
    Sound.heat(s.i / list.length > .75 ? 2 : s.i / list.length > .35 ? 1 : 0);
    if (!worth) Sound.play('snip'); else if (last <= 6 || sec > .7) Sound.play('word', fuss(w)); else Sound.play('score', Math.floor(s.i / list.length * 12));
    who.forEach(pid => {
      const t = tower(pid), cat = t && $('.cat', t), half = worth && !secret ? whirl(pid, sec) : 0; if (half) swap(pid, t, half); else paint(pid); if (!cat) return;
      t.classList.add('on'); const by = times(x, pid); $('.lift', t).insertAdjacentHTML('beforeend', `<span class="bub ${worth ? '' : 'none'} ${sec > .45 ? 'after' : ''}">+${gain(x, pid)}${by > 1 && by !== timed(x) ? ` <i class="${by > (only ? 2 : 1) ? 'au' : ''}">×${by}</i>` : ''}</span>`);
      t.querySelectorAll('.cat').forEach(cat => mood(cat, !worth ? 'sad' : only && worth >= 6 ? 'love' : 'happy', Math.max(500, sec * 900))); if (!secret && !half) Fx.anim($('.sum', t), [{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 260 });
      if (sec > .45 && worth && who.length < 5) spin(pid, times(x, pid) > 1);
      if (sec > .3 && worth) { const r = $('.block', t).getBoundingClientRect(), a = r.left + r.width / 2, b = r.top; Fx.burst(a, b, only ? 8 : 4, [(q => q.color || Art.at(q.cat).scarf)(players.find(p => p.pid === pid)), '#fffaf0'], ['pom', 'scrap'], .6); }
    });
    const from = worth && (sec > .35 || w.length > 6) && tower(who[0]); // a quick list keeps its fireworks for the long words
    if (from) { const [a, b] = Fx.mid($('.cat', from)); fireworks(w.length, a, b, 1, 1, innerWidth > 760); } // on each side of the word, never through it
    if (worth && w.length > 6) { Fx.shake($('.towers'), 6); app.querySelectorAll('.tower .cat').forEach((c, i) => Fx.anim(c, [{ transform: 'none' }, { transform: `translateY(-${w.length > 7 ? 1.9 : 1}em) rotate(${i % 2 ? 7 : -7}deg)` }, { transform: 'none' }], { duration: 520, delay: i * 50, easing: 'ease-out' })); }
    if (last === 1) later(sec * 1000, after); else later(sec * 1000, step);
  }
  const addUp = () => { unlight(); while (s.i < list.length) { const x = list[s.i++]; x[1].forEach(pid => { sums[pid] += gain(x, pid); counts[pid]++; }); } };
  const after = () => kind === 'round' ? award() : secret ? climb() : hush();
  // The round's winner is given a sceptre, which comes down turning into their paw.
  function award() {
    addUp(); const most = Math.max(...players.map(p => sums[p.pid])); won = most > 0 ? players.filter(p => sums[p.pid] === most).map(p => p.pid) : []; Sound.heat(0);
    const el = $('.reveal'); if (el) el.outerHTML = s.html();
    if (!won.length) { Sound.play('sad', players[0].cat); return later(2600, done); }
    $('.towers')?.classList.add('lit'); Sound.play('fanfare'); setTimeout(() => { if (show === s) Sound.play('applause'); }, 1300);
    won.forEach(pid => { const t = tower(pid), held = t && $('.held', t); if (!held) return;
      Fx.anim(held, [{ transform: 'translateY(-60vh) rotate(-540deg) scale(1.7)' }, { transform: 'translateY(0) rotate(12deg) scale(1.15)', offset: .8 }, { transform: 'rotate(12deg)' }], { duration: 1100, easing: 'cubic-bezier(.3,.7,.4,1)' });
      setTimeout(() => { if (show !== s || !held.isConnected) return; const [a, b] = Fx.mid(held); Fx.burst(a, b, 26, ['#ffdf5e', '#fff6c4', '#ff8fae', '#c9b6ff'], ['star', 'pom'], 1); t.querySelectorAll('.cat').forEach(c => mood(c, 'love', 4500)); Sound.play('love', players.find(p => p.pid === pid).cat); }, Fx.still.matches ? 0 : 950); });
    Fx.confetti(50); app.querySelectorAll('.tower').forEach((t, i) => { if (!won.includes(t.dataset.pid)) setTimeout(() => t.querySelectorAll('.cat').forEach(c => { mood(c, 'happy', 3000, false); cast.pose(c, 'clap', 3000); }), 1100 + i * 90); });
    later(6500, done);
  }
  // Everybody rises together. Those with the lowest totals stop first, and the last two never stop here.
  // On a big screen the crown to be won hangs under the title, the same one whoever wins, and each player has a lamp.
  const stage = () => {
    const el = $('.reveal'); if (!floor || !Net.tv && innerWidth <= 760 || !el || $('.prizecrown', el) || players.length < 2) return; el.classList.add('staged');
    const mid = innerWidth / 2, H = innerHeight, foot = $('.towers', el).getBoundingClientRect().bottom, down = Math.max(-H * .07, Math.min(H * .063, H * .883 - foot)); el.style.setProperty('--down', down + 'px'); // the spools stay clear of the ribbon below them
    const ways = players.map(p => { const t = tower(p.pid); if (!t) return ''; const b = t.getBoundingClientRect(), x = b.left + b.width / 2, w = b.width * .48, y = b.bottom - H * .008, x0 = mid + (x - mid) * .25; return `<path data-of="${p.pid}" d="M${x0 - 9} 0L${x - w} ${y}Q${x} ${y + H * .035} ${x + w} ${y}L${x0 + 9} 0Z"/>`; }).join('');
    el.insertAdjacentHTML('afterbegin', `<div class="lamps" aria-hidden="true"><svg viewBox="0 0 ${innerWidth} ${H}" preserveAspectRatio="none"><defs><linearGradient id="lampray" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop stop-color="#ffe2a0" stop-opacity=".5"/><stop offset=".85" stop-color="#ffd48a" stop-opacity=".05"/></linearGradient></defs>${ways}</svg></div><div class="prizecrown" aria-hidden="true">${Art.crownIcon(3)}</div>`);
  };
  const unmap = () => { $('.chart')?.remove(); $('.told-n')?.remove(); $(floor ? '.none' : '.reel')?.remove(); $('.reel')?.classList.add('gone'); $('.spot')?.classList.remove('mapped'); $('.reveal')?.classList.remove('charted'); };
  function climb() {
    addUp(); const order = [...players].sort((a, b) => sums[a.pid] - sums[b.pid]), totals = players.map(p => sums[p.pid]), goal = sums[order.at(-2).pid] || sums[order.at(-1).pid];
    if (!Math.max(...totals)) return done();
    const levels = [...new Set(order.filter(p => sums[p.pid] < goal).map(p => sums[p.pid]))], up = v => .3 + .7 * v / goal; let at = 0, k = 0, note = 0; clearInterval(s.notes);
    s.climb = true; unmap(); stage(); Sound.heat(2); const spot = text => { const b = $('.bigword'); if (b) b.innerHTML = text ? `<p class="crownline"><b>${text}</b></p>` : ''; };
    const el = $('.reveal'); if (el) { $('.kick', el).textContent = kick(); $('.trail', el).innerHTML = ''; } spot('');
    const rise = (v, ms, then) => { lift = up(v); at = v; players.forEach(p => { const t = tower(p.pid); if (!t || stopped[p.pid]) return; t.classList.add('on'); whirl(p.pid, .95); t.style.setProperty('--rise', ms + 'ms'); t.style.setProperty('--h', height(p.pid)); }); $('.towers')?.classList.add('lit', 'rising');
      clearInterval(s.notes); s.notes = setInterval(() => { if (show !== s) return clearInterval(s.notes); Sound.play('score', Math.min(13, note++ % 14)); }, 330); later(ms, () => { clearInterval(s.notes); then(); }); };
    const next = () => {
      const v = levels[k++];
      if (v === undefined) return rise(goal, Math.max(1500, 3600 * (goal - at) / goal), hush);
      rise(v, Math.max(700, 3600 * (v - at) / goal), () => {
        const out = players.filter(p => sums[p.pid] === v), left = players.length - Object.keys(stopped).length - out.length;
        out.forEach(p => { stopped[p.pid] = { h: lift, total: v, place: Core.place(totals, v) }; const t = tower(p.pid); if (!t) return; t.classList.remove('on'); paint(p.pid); if ($('.staged')) { t.classList.add('out'); $(`.lamps [data-of="${p.pid}"]`)?.classList.add('off'); $('.block', t).insertAdjacentHTML('beforeend', `<i class="rank">${T('Place {0}', stopped[p.pid].place).replace('Place ', '')}</i>`); } Fx.anim($('.sum', t), [{ transform: 'scale(2)' }, { transform: 'none' }], { duration: 420 }); t.querySelectorAll('.cat').forEach(c => mood(c, 'sad', 1800)); });
        Sound.play('hop'); Sound.play('sad', out[0].cat); spot(T(out.length > 1 ? '{0} stop here. {1} still climbing!' : '{0} stops here. {1} still climbing!', out.map(p => esc(p.name)).join(T(' and ')), left)); later(1500, next);
      });
    };
    later(700, next);
  }
  function hush() {
    clearInterval(s.notes); addUp();
    if (!players.some(p => sums[p.pid] > 0)) return done();
    s.hush = true; unmap(); stage(); Sound.music('none'); Sound.heat(0); Sound.hold(16); Sound.hush(1); lights('low'); toldAt = Date.now(); // a breath, then a roll of drums that swells, and the orchestra, whose great chord comes with the name
    const drum = players.length > 1, wait = drum ? 5000 : 2900;
    if (drum) setTimeout(() => { if (show !== s) return; Sound.play('drums'); if (!Fx.still.matches) $('.towers')?.animate(Array.from({ length: 61 }, (_, i) => ({ transform: `translate(${(i % 2 ? 1 : -1) * (.5 + i / 18)}px, ${(i % 4 < 2 ? 1 : -1) * i / 40}px)` })), { duration: 4600 }); }, 400);
    setTimeout(() => { if (show === s) Sound.play('tutti'); }, wait - 2000);
    players.forEach(p => { paint(p.pid); const t = tower(p.pid); if (t) t.querySelectorAll('.cat').forEach(c => mood(c, 'shock', wait + 300, false)); });
    const el = $('.reveal'); if (el) { el.classList.add('hush'); $('.kick', el).textContent = kick(); $('.bigword', el).innerHTML = '<span class="dots big"><i>●</i><i>●</i><i>●</i></span>'; $('.trail', el).innerHTML = ''; }
    later(wait, done);
  }
  s.skip = () => { if (s.hush) return; clearTimeout(s.timer); clearInterval(s.notes); if (kind !== 'round') hush(); else if (won) done(); else award(); };
  setTimeout(() => { // the numbers to come are sewn while the title shows
    if (show === s && !secret) players.forEach(p => { const t = tower(p.pid); if (t) turnOf(p.pid, t); });
    const jobs = [...app.querySelectorAll('.tower')].flatMap(t => { const c = getComputedStyle(t).getPropertyValue('--c'), sum = $('.sum', t), n = $('.count-w', t); return [...(sum ? Sew.ready(sum, c, '0123456789', true) : []), ...(n ? Sew.ready(n, c, '0123456789' + [...new Set(plural(1, 'word') + plural(2, 'word'))].join('').replace(/\d/g, ''), true) : [])]; });
    const go = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 7) jobs.shift()(); if (jobs.length && show === s) setTimeout(go, 9); }; go();
  }, 60);
  later(1500, step);
}
/* ---------- The crowning ----------
   The room goes dark. A lamp lights up above the winner, the crown flies there, the winner's own air is played and the
   others clap their paws. */
function lights(mode) { if ((document.body.dataset.lights || '') === mode) return; if (mode) document.body.dataset.lights = mode; else { delete document.body.dataset.lights; clearTimeout(lights.t); } if (mode !== 'show') $('#beams')?.remove(); }
function spotlights(cats) {
  if (Fx.still.matches || !cats.length) return;
  lights('show'); $('#beams')?.remove();
  // One lamp above each winner; companions of one podium share theirs.
  const xs = cats.map(c => Fx.mid(c)[0]).sort((a, b) => a - b).reduce((l, x) => { const g = l.at(-1); if (g && x - g.at(-1) < innerWidth * .11) g.push(x); else l.push([x]); return l; }, []).map(g => g.reduce((a, b) => a + b) / g.length);
  const box = document.createElement('div'); box.id = 'beams'; box.setAttribute('aria-hidden', 'true'); box.className = xs.length > 1 ? 'many' : ''; box.innerHTML = xs.map(x => `<b class="glow" style="left:${x}px"></b><i class="lamp" style="left:${x}px"></i>`).join(''); bg.after(box);
  clearTimeout(lights.t); lights.t = setTimeout(() => lights(''), 12500);
}
// The winner's air, and paws clapping all around.
function salute(cat, others) {
  Sound.play('air', cat); Sound.play('applause');
  others.forEach((c, i) => setTimeout(() => { if (c.isConnected) { mood(c, 'happy', 3800, false); cast.pose(c, 'clap', 3800); } }, 250 + i * 120));
}
const onStage = () => [...app.querySelectorAll('.podium .cat, .crowd .cat, .tower .cat')];
function cheer() {
  if (Date.now() - toldAt > 6000) { Sound.hold(9); Sound.play('crash'); } // without the reveal there was no great chord
  Fx.confetti(170); setTimeout(() => { Fx.cannon(-1, 60); Fx.cannon(1, 60); }, 1000);
}
const series = l => l.length > 1 ? l.slice(0, -1).join(', ') + T(' and ') + l.at(-1) : l.join('');
const crownText = n => T(Art.crownNames[Art.crownLevel(n)]) + (n > 1 ? `, ${T('{0} wins in a row', n)}` : '');
// The name of the winner in big wool colours, a letter at a time. It shrinks for long names and only breaks between words.
const banner1 = text => { let i = 0; const words = text.split(' '), long = Math.max(...words.map(w => [...w].length), Math.min(16, [...text].length)); return `<div class="big crown wools" role="heading" aria-level="1" aria-label="${esc(text)}" style="--n:${long};--all:${[...text].length}">${words.map(w => `<span aria-hidden="true">${[...w].map(l => `<i style="--i:${i}" class="w${i++ % 5}">${esc(l)}</i>`).join('')}</span>`).join(' ')}</div>`; };
function winner(rows) {
  const top = Math.max(...rows.map(r => r.total)), win = rows.filter(r => r.total === top), best = Math.max(1, ...win.map(winsOf));
  return `${banner1(top === 0 ? T('Nobody scored') : win.length > 1 ? T('{0} tie', series(win.map(w => w.name))) : T('{0} wins', win[0].name))}${top ? `<p class="crownline">${Art.crownIcon(best)}<b>${crownText(best).split(/(?<=,) /).map(x => `<span>${x}</span>`).join(' ')}</b></p>` : ''}`;
}
const winsOf = r => Core.winsInARow(tables(), r.name, r.pid);
// The crown leaves the cat that wore it and flies to the winner, where it turns into the crown the winner has earned.
// A winner who had it already sees it rise and come back finer. With no crown in the room, a new one comes down.
function passCrown(rows) {
  const top = Math.max(...rows.map(r => r.total)); if (!top) return lights('');
  if (Fx.still.matches) { lights(''); setTimeout(() => { if ($('.podium')) Sound.play('air', rows.find(r => r.total === top).cat); }, 3000); return; }
  const win = rows.filter(r => r.total === top), lost = rows.filter(r => r.wore && r.total !== top), names = list => list.map(r => esc(r.name)).join(T(' and '));
  const cat = r => app.querySelector(`.podium [data-pid="${r.pid}"] .cat, .crowd [data-pid="${r.pid}"] .cat`), hat = r => $('.crownart', cat(r)), line = $('.crownline'), text = line.innerHTML;
  // The podium shows how it ends. Go back to how it started: the old crown on the old head.
  win.forEach(r => { hat(r).style.visibility = 'hidden'; });
  const old = new Map(lost.map(r => { const g = $('.bob', cat(r)); g.insertAdjacentHTML('beforeend', Art.hat(r.wore)); return [r, g.lastElementChild]; }));
  const kept = win.filter(r => r.wore), worn = new Map(kept.map(r => { const g = $('.bob', cat(r)); g.insertAdjacentHTML('beforeend', Art.hat(r.wore)); return [r, g.lastElementChild]; }));
  line.innerHTML = `<b>${lost.length ? T('The crown passes from {0} to {1}', names(lost), names(win)) : kept.length ? T('{0} keeps the crown', names(kept)) : T('A crown for {0}', names(win))}</b>`;
  spotlights(win.map(cat)); lost.concat(rows.filter(r => !r.wore && r.total !== top)).forEach(r => cast.pose(cat(r), 'hope', 2200));
  // Where a crown sits on a cat, and how large it is there.
  const spot = (r, wins) => { const b = cat(r).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 27 / 140, k: b.width / 120 * Art.hatSize(wins) }; };
  const flights = win.map((r, i) => ({ to: r, from: worn.has(r) ? r : lost[i] })); // from is empty when there is no old crown for this winner
  lost.slice(win.length).forEach((r, i) => flights.push({ to: win[i % win.length], from: r }));
  setTimeout(() => {
    if (!line.isConnected) return; // the screen has moved on
    Sound.play('crown');
    flights.forEach(({ to, from }, n) => {
      const wins = from ? from.wore : winsOf(to) || 1, b = spot(to, winsOf(to) || 1), a = from ? spot(from, wins) : { x: b.x, y: -40, k: b.k * 1.6 }, same = from === to;
      (old.get(from) || worn.get(from))?.remove();
      if (from && !same) mood(cat(from), 'sad', 6000);
      const f = document.createElement('div'); f.className = 'flying'; f.innerHTML = Art.crownIcon(wins, true); document.body.append(f);
      const up = same ? Math.min(innerHeight * .24, a.y - 60) : from ? Math.max(90, innerHeight * .2) : 0, far = Math.abs(b.x - a.x);
      const at = t => { const e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(Math.PI * e) * up, k: (a.k + (b.k - a.k) * e) * (1 + Math.sin(Math.PI * e) * .7), turn: same || !from ? e * 360 : (b.x < a.x ? -1 : 1) * e * 360 }; };
      const ms = 1900 + Math.min(500, far * .6), frames = Array.from({ length: 31 }, (_, i) => { const p = at(i / 30); return { transform: `translate(${p.x}px,${p.y}px) rotate(${p.turn}deg) scale(${p.k})` }; });
      // A thread of wool runs out behind the crown and is wound in when it lands.
      const thread = document.createElement('div'); thread.className = 'thread'; thread.innerHTML = `<svg><path pathLength="1" d="M${Array.from({ length: 31 }, (_, i) => { const p = at(i / 30); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('L')}"/></svg>`; thread.style.setProperty('--ms', ms + 'ms'); f.before(thread); setTimeout(() => thread.remove(), ms + 700);
      f.animate(frames, { duration: ms, easing: 'linear', fill: 'forwards' });
      for (let i = 1; i < 14; i++) setTimeout(() => { if (f.isConnected) { const p = at(i / 14); Fx.burst(p.x, p.y, 3, ['#ffdf5e', '#fff6c4', '#ffffff'], ['star'], .35); } }, ms * i / 14);
      setTimeout(() => {
        f.remove(); if (!line.isConnected) return;
        const g = hat(to); g.style.visibility = ''; Fx.anim(g, [{ transform: 'scale(2.1)' }, { transform: 'scale(.85)' }, { transform: 'none' }], { duration: 520 });
        line.innerHTML = text; Fx.anim(line, [{ transform: 'scale(1.25)' }, { transform: 'none' }]);
        const [x, y] = [b.x, b.y - 10]; Fx.burst(x, y, 34, ['#ffdf5e', '#fff6c4', '#ff8fc0', '#7ff0e2'], ['star', 'pom'], 1.1); Sound.play('crash'); mood(cat(to), 'love', 5000); if (!n) setTimeout(() => { if (line.isConnected) { const kings = new Set(win.map(cat)); salute(to.cat, onStage().filter(c => !kings.has(c))); } }, 420);
      }, ms);
    });
  }, 2300);
}
