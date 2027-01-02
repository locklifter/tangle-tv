// After a round played alone: the count, the results, and what a word means.
/* ---------- What a word means ---------- */
// The meanings are in one file for each language and first letter: e holds [word, kind, sense, sense…], w says which of
// those belong to a word as it was played.
// A file weighs up to 2.5 MB: it is read beside the page, because reading it there held the picture up (130 ms of a slow TV, 2027-01-01).
const meaningOf = (() => {
  const here = {}, waiting = new Map(); let reader = null, n = 0;
  const code = `const files = {}; onmessage = async ({ data: [n, url, w] }) => { try { const d = await (files[url] ||= fetch(url).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { delete files[url]; throw e; })); postMessage([n, [d.w[w] ?? []].flat().map(i => d.e[i])]); } catch { postMessage([n, null]); } }`;
  const open = () => { const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), r = new Worker(url), end = (n, found) => { const f = waiting.get(n); waiting.delete(n); f?.(found); }; r.onmessage = ({ data }) => end(...data); r.onerror = () => { reader = false; for (const n of [...waiting.keys()]) end(n, null); }; return r; };
  const read = (w, url) => new Promise(ok => { try { reader ??= open(); } catch { reader = false; } if (!reader) return ok(null); waiting.set(++n, ok); reader.postMessage([n, new URL(url, location.href).href, w]); });
  // Where there is no such reader, or it failed, the page reads the file itself.
  const plain = (w, url) => (here[url] ||= fetch(url).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { delete here[url]; throw e; })).then(d => [d.w[w] ?? []].flat().map(i => d.e[i]));
  return async (w, l) => { const url = `def-${l}-${w[0]}.json`; return await read(w, url) || plain(w, url); };
})();
const tellable = () => [...app.querySelectorAll('[data-word],[data-mean]')], wordOf = b => b.dataset.word || b.dataset.mean;
let reading = 0; // which word was asked for last: the answer of an earlier one comes too late
async function openMeaning(b) {
  const w = wordOf(b), l = Core.lang(), box = $('#meaning'), list = tellable(), i = list.indexOf(b), mine = ++reading, still = () => mine === reading && tellable().length, name = Core.show(w, l); box.dataset.at = i;
  // On a phone the window covers the board, so the way of the word is drawn on a small one beside its meaning.
  const from = b.dataset.word && !Net.tv && innerWidth <= 760 && $('[data-reveal]'), o = from && JSON.parse(from.dataset.reveal), path = o && Core.pathFor(o.letters, o.size, w) || [], m = { kind: 'meaning', tv: Net.tv, name, word: [...name], board: path.length ? { letters: o.letters, size: o.size, path } : null, turn: list.length > 1, moreSay: T('More') };
  const site = Net.tv ? {} : { site: `https://${l}.wiktionary.org/wiki/${encodeURIComponent(name)}`, siteSay: T('Look it up in Wiktionary') }, slow = setTimeout(() => still() && showMeaning({ ...m, say: T('Looking it up…'), soft: true }), 180); let more; // most answers are there before one could read that
  try {
    const found = await meaningOf(w, l);
    more = found.length ? { entries: found.map(([name, kind, ...senses]) => ({ name, kind, senses })), source: l === 'fr' ? T('Meanings from French Wiktionary, CC BY-SA 4.0, shortened') : T('Meanings from WordNet and Webster’s 1913, shortened') } : { say: T('This word counts, but its meaning is not in our dictionary.'), ...site };
  } catch { more = { say: T('The meaning didn’t load. Check your connection.'), ...site }; }
  clearTimeout(slow); if (still()) showMeaning({ ...m, ...more });
}
// What is read aloud, and the real buttons; windows.js draws it all.
function showMeaning(m) {
  const box = $('#meaning'), had = box.contains(document.activeElement) && document.activeElement.dataset.at, button = (act, at, name) => `<button data-act="${act}" data-at="${at}" aria-label="${T(name)}" title="${T(name)}"></button>`; m.fresh = box.hidden;
  const says = m.say ? `<p>${esc(m.say)}</p>${m.site ? `<a data-at="site" href="${m.site}" target="_blank" rel="noopener noreferrer">${m.siteSay}</a>` : ''}` : m.entries.map((e, i) => `<h3>${esc(e.name)} <small>${esc(e.kind)}</small></h3><ol>${e.senses.slice(0, e.open ? undefined : 2).map(s => `<li>${esc(s)}</li>`).join('')}</ol>${e.senses.length > 2 && !e.open && !m.tv ? `<button data-act="meaningmore" data-at="more${i}">${m.moreSay}</button>` : ''}`).join('') + `<p>${m.source}</p>`;
  const page = $('.winpage', box) || box.appendChild(Object.assign(document.createElement('div'), { className: 'winpage' }));
  page.innerHTML = `<h2>${esc(m.name)}</h2>${m.tv ? '<button data-act="meaningdone" hidden></button>' : button('meaningdone', 'shut', 'Close') + (m.turn ? button('wordbefore', 'before', 'Previous word') + button('wordafter', 'after', 'Next word') : '')}<div><div class="senses">${says}</div></div>`;
  box.hidden = false; document.body.classList.add('reading'); showPane(box, m); if (had) (page.querySelector(`[data-at=${had}]`) || $('[data-at=shut]', page))?.focus({ preventScroll: true });
}
function moreMeaning(b) { const box = $('#meaning'), m = box.m; m.entries[b.dataset.at.slice(4)].open = true; m.top = b.closest('.scroller')?.scrollTop || 0; showMeaning(m); }
function closeMeaning() { reading++; const box = $('#meaning'); if (box.hidden) return; box.hidden = true; shutPane(box); box.innerHTML = ''; document.body.classList.remove('reading'); }
function nextWord(by) { const list = tellable(); if (list.length) list[(+$('#meaning').dataset.at + by + list.length) % list.length].click(); }
new MutationObserver(() => { if (!$('#meaning').hidden && !tellable().length) closeMeaning(); }).observe(app, { childList: true });

/* ---------- Results of one round ---------- */
const byValue = (a, b) => b.length - a.length || (a < b ? -1 : 1);
function othersOf(g) {
  const key = `${g.t0}:${g.round}`; if (party.heard?.key !== key) party.heard = { key, by: {} };
  for (const [pid, p] of players()) if (pid !== me.pid && p.r === g.round && typeof p.words === 'string') party.heard.by[pid] = { pid, name: clean(p.name) || T('Player'), words: [...new Set(p.words.slice(0, 2000).split(','))].filter(w => /^[a-z]{3,25}$/.test(w)), au: String(p.au || '').slice(0, 600).split(',') };
  return g.seats.map((pid, i) => party.heard.by[pid] && { ...party.heard.by[pid], cat: Math.round(num(g.cats[i], 0, Art.cats.length - 1, 0)) }).filter(Boolean);
}
// The board of a round with its words, a page drawn by ledger.js. shared: words found by more than one player, or null when one person played. hide: leave out the points.
// others: the words of everyone else in the party, one list at a time, chosen by a head. of: what it shows, asked again when something of it changes:
//   { title, say, back: what the way back is, as attributes, or end: how an adventure board went (trail.js), letters, size, mine, rule, shared, strike, hide, others, more: cards before the words }
let rereading = null, whoseWords = '';
function boardOf({ title, say, letters, size, mine, shared = null, strike, hide, rule = null, others = [], more = [], end }) {
  const own = new Set(mine), x = others.find(o => o.pid === whoseWords), got = x ? x.words : mine, all = new Set([...mine, ...others.flatMap(o => o.words)]), missed = Core.suggest(letters, size).filter(w => !all.has(w)).sort(byValue); let n = 0;
  const tag = (w, { shared, strike, hide, rule, also } = {}) => { const star = rule?.special && Core.boosted(rule, w) || !!rule?.au?.includes(w), base = Core.points(w), p = Core.worth(w, shared, strike, star ? 1 : 0); return { w: Core.show(w), key: w, at: 'word' + n++, n: Math.min(7, w.length), also, ...(hide ? {} : { points: p, star: star && !!p, sum: p > base ? `${base} × ${p / base} =` : '', dead: !p, twice: !!shared && !shared.has(w) }) }; }, head = (pid, cat, name, words) => ({ num: 'whose:' + pid, pid, cat, name, n: words.length, mood: 'happy', on: pid === (x?.pid || '') });
  const notes = [x && got.some(w => own.has(w)) && T('A check marks the words you found too.'), !hide && shared && mine.some(w => !shared.has(w)) && T('Words that only you found count double.'), !hide && shared && strike && mine.some(w => shared.has(w)) && T('Crossed-out words were found by someone else too, so they score nothing.')].filter(Boolean);
  return { kind: 'words', tv: Net.tv, title, say, back: end ? '' : T('Back'), ...(end ? { end } : {}), board: { letters, size, gold: rule?.gold, hint: T('Tap a word to see its path and what it means.') }, cards: [...more.map(c => ({ type: 'found', parts: [{ title: c.title, say: c.say, words: [] }, ...(c.words.length ? [{ title: c.list, words: c.words.map(w => tag(w)) }] : [])] })),
    { type: 'found', whose: others.length ? [head('', myCat(), T('You'), mine), ...others.map(o => head(o.pid, o.cat, o.name, o.words))] : [], parts: [{ title: x ? T(got.length ? 'Words of {0}' : '{0} found no words this time', x.name) : T(got.length ? 'You found' : 'You found no words this time'), words: [...got].sort(byValue).map(w => tag(w, { shared, strike, hide, rule: x ? { ...rule, au: x.au } : rule, also: !!x && own.has(w) })), notes }, ...(rule?.quest ? [] : [{ title: T('{0} left behind', plural(missed.length, 'everyday word')), words: missed.slice(0, 40).map(w => tag(w, { hide })) }])] }] }; // an adventure board can be played again, so what was missed stays a secret
}
function boardPage(of, same, mark = '', then) {
  rereading = { of, mark }; if (!same) whoseWords = ''; const at = same && $('.hall.soloboard .scroller'), top = at ? at.scrollTop : 0, size = at ? at.style.cssText : '', high = at ? at.firstElementChild.style.height : '', o = of(), model = () => boardOf(of()), m = boardOf(o);
  hallPage(() => { app.innerHTML = `<div class="hall porch soloboard drawnlong ${mark}"><i hidden data-reveal='${esc(JSON.stringify({ letters: o.letters, size: o.size }))}'></i><div class="scroller" style="${size}"><div style="height:${high}"><h1>${esc(m.title)}</h1>${m.end ? endPage(m.end) : `<button ${o.back} data-at="back">${m.back}</button>`}<p>${esc(m.say || '')}</p><p class="letters" role="img" aria-label="${T('Letters: {0}', o.letters.join(' '))}"></p>${m.cards.map(c => `${c.whose?.length ? `<div role="group" aria-label="${T('Words of the round')}">${c.whose.map(f => `<button data-act="whose" data-v="${esc(f.pid)}" data-at="${esc(f.num)}" aria-pressed="${f.on}">${esc(f.name)} ${f.n}</button>`).join('')}</div>` : ''}${c.parts.map(p => `<h2>${esc(p.title)}</h2>${p.say ? `<p>${esc(p.say)}</p>` : ''}<div class="words">${p.words.map(w => `<button data-word="${esc(w.key)}" data-at="${w.at}" aria-pressed="false">${esc(w.w)} ${w.points ?? ''}</button>`).join('')}</div>${(p.notes || []).map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}`).join('')}</div></div></div>`; $('.hall.soloboard .scroller').scrollTop = top; if (hall?.m.kind === 'words') Ledger.ready($('.hall.soloboard'), m); paintTabs(); }, model, () => { const box = $('.hall.soloboard .scroller'); if (box && top && Math.abs(box.scrollTop - top) > 2) box.scrollTop = top; then?.(); });
}
let shown = null, standing1 = null; // standing1: today's standing, once it is known: { id, rows, others }
// What solo.js shows of a game played alone.
const pickOf = (title, w, best) => w && { title, word: Core.show(w).toUpperCase(), best };
function bestBefore(r) { const same = records().filter(x => x.kind === r.kind && langOf(x) === langOf(r) && x.size === r.size && x.secs === r.secs && x.id !== r.id); return same.length ? Math.max(...same.map(x => x.score)) : null; }
function picksOf(r) { const mine = new Set(r.w.map(w => w[0])); return [[T('Your finest word'), [...mine].sort(byValue)[0], true], [T('The one that got away'), Core.suggest(r.letters, r.size).filter(w => !mine.has(w)).sort(byValue)[0], false]].filter(x => x[1]); }
function newsOf(r) {
  const s = r.kind === 'daily' ? Core.streak(records().filter(x => x.kind === 'daily').map(x => x.day), today()) : 0, best = bestBefore(r);
  return s ? T('{0} in a row. Next puzzle tomorrow.', plural(s, 'day')) : best === null ? '' : r.score > best ? `${T('New record!')} ${T('Before: {0}', best)}` : T('Your best is {0}.', best);
}
const unitOf = (n, what) => plural(n, what).replace(/^\S+\s/, '');
function scoreOf(r) {
  const daily = r.kind === 'daily', won = Shop.of(r, me.pid), rows = daily && standing1?.id === r.id ? standing1.rows : [];
  return { kind: 'score', cat: me.cat, look: me.look, stars: starsOf(r), nums: [[String(r.score), Art.icon('star')], [String(r.w.length), Art.icon('list')], ...(won ? [['+' + won, '', true]] : [])], news: newsOf(r),
    stand: rows.length ? { title: T('Today’s standing'), small: T('Buttons given tomorrow'), pts: T('pts'), no: T('hasn’t played yet'), rows } : null, picks: picksOf(r).map(x => pickOf(...x)), go: daily ? T('Play solo') : T('Play again'), copy: daily ? T('Copy result') : '', left: daily ? '' : Art.icon('list'), right: Art.icon('grid') };
}
function results(r, again) {
  endShow();
  if (veiled('party', 'results', () => results(r, again))) return;
  Core.use(langOf(r)); view = 'results'; shown = r; scene('party', 'results');
  const daily = r.kind === 'daily', best = bestBefore(r), got = starsOf(r), won = Shop.of(r, me.pid), still = () => shown === r && view === 'results', button = (act, at, cls, text, name) => `<button class="btn ${cls}" data-act="${act}" data-at="${at}" ${name ? `aria-label="${name}"` : ''}>${text}</button>`;
  hallPage(() => {
    app.innerHTML = `<div class="hall porch alone"><h1>${T('{0} of 3 stars', got)}</h1>${ghostMe('happy')}<p class="nums">${plural(r.score, 'point')}, ${plural(r.w.length, 'word')}${won ? `, <b class="coin">+${won}</b>` : ''}</p><p>${newsOf(r)}</p><p id="daystand"></p>
      <i hidden data-reveal='${esc(JSON.stringify({ letters: r.letters, size: r.size }))}'></i>${picksOf(r).map(([title, w], i) => `<button class="pick" data-word="${esc(w)}" data-at="pick${i}" aria-pressed="false" aria-label="${title}: ${esc(Core.show(w))}">${word(w)}</button>`).join('')}
      ${daily ? button('solo', 'go', 'hot', T('Play solo')) + button('copy', 'copy', 'line', T('Copy result')) : button('solo', 'left', 'line', '', T('Settings')) + button('solo-go', 'go', 'hot', T('Play again'))}${button('to-board', 'right', 'line', '', T('See the board'))}</div>`; paintTabs();
  }, () => scoreOf(r), () => { if (!again && still()) { hall.begin({}); mood($('.bigcat .cat'), !r.score ? 'sad' : best !== null && r.score > best ? 'love' : 'happy', 4000); } });
  if (daily && Store.saves && standing1?.id !== r.id) house.today(r, still).then(d => { if (!d || !still()) return; standing1 = { id: r.id, ...d }; tellStanding(); if ($('.soloboard')) soloWords(r, true); else porchAgain(); });
  else if (daily) tellStanding();
}
function tellStanding() { const p = $('#daystand'); if (p) p.textContent = (standing1?.rows || []).map(x => x.place ? `${x.place}. ${x.name}, ${plural(x.score, 'point')}` : `${x.name}, ${T('hasn’t played yet')}`).join('. '); }
// The board of that game, with every word of it. It is as long as the words are many, so it is a page to scroll, apart.
function soloWords(r, same) {
  boardPage(() => ({ title: plural(r.score, 'point'), say: T('{0}, including {1} of {2} everyday words on the board.', plural(r.w.length, 'word'), r.common[0], r.common[1]), back: 'data-act="from-board"', letters: r.letters, size: r.size, mine: r.w.map(w => w[0]), more: standing1?.id === r.id && standing1.others ? [standing1.others] : [] }), same);
}

/* ---------- The end of a round for one player ----------
   The words come back one at a time, traced on the board, while the score winds a yarn past three stars and the best
   score so far. The finest word is kept for last, then comes the verdict. */
// A padded, knitted star; one that is missing leaves a stitched empty place.
const STAR = 'M0-10.200C1.400-10.200 2.700-5.400 3.900-4.500S10.300-3.900 10.700-2.600 6.800 1.300 6.300 2.700 7.700 8.600 6.600 9.400 1.500 6.700 0 6.700-5.500 10.200-6.600 9.400-5.800 4.100-6.300 2.700-11.100-1.300-10.700-2.600-5.100-3.600-3.900-4.500-1.400-10.200 0-10.200z';
const starsOf = r => Core.goals(r.letters, r.size, r.secs).filter(g => r.score >= g).length;
const verdicts = ['Just warming up', 'Nicely done!', 'Superb!', 'Purrfection!'];
function finale(r) {
  Core.use(langOf(r)); const best = bestBefore(r) || 0, goals = Core.goals(r.letters, r.size, r.secs), list = r.w.map(w => w[0]).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)), end = Math.max(goals[2], best) * 1.12;
  if (!list.length) return results(r);
  view = 'finale'; shown = r; scene('night', 'play'); endShow(); scrollTo(0, 0);
  const pace = Math.min(800, Math.max(150, 8000 / list.length)), now = { sum: 0, stars: 0, beaten: false, text: T('Let’s count your words'), told: false }; // now: what is on view, should the screen be drawn again
  const s = show = { timer: 0 }, mine = () => show === s, later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (mine()) f(); }, ms); }, draw = f => { if (hall?.m.kind === 'sum' && hall.box?.isConnected) f(hall.own); }, say = t => { const p = $('.counted'); if (p) p.textContent = t; }, feel = (...a) => mood($('.bigcat .cat'), ...a);
  const close = () => results(r); s.skip = close;
  hallPage(() => { app.innerHTML = `<div class="hall porch finale"><p class="counted" aria-live="polite">${now.text}</p>${ghostMe('happy')}<button class="btn line" data-act="skip" data-at="skip">${T('Skip')}</button></div>`; paintTabs(); },
    () => ({ kind: 'sum', told: now.told, cat: me.cat, look: me.look, letters: r.letters, size: r.size, gold: r.gold ?? -1, goals, best, end, bestText: T('Best {0}', best), beatText: T('New best!'), skip: T('Skip'), unit: n => unitOf(n, 'point'), now: () => now }), () => { if (mine()) later(700, step); });
  later(9000, close); // it could not be drawn
  function add(w, last) {
    const path = Core.pathFor(r.letters, r.size, w) || [], p = Core.points(w); now.sum += p; now.text = '';
    if (last || pace > 450) Sound.play('word', fuss(w)); else Sound.play('score', Math.floor(now.sum / end * 12));
    say(`${Core.show(w)}, +${p}`); draw(d => { const at = d.word(Core.show(w).toUpperCase(), path, p, now.sum, last); if (at && (last || pace > 300)) { Fx.burst(...at, last ? 26 : 5, undefined, last ? ['pom', 'star'] : ['pom', 'scrap'], last ? 1.1 : .6); fireworks(w.length, ...at, .7); } });
    for (let i = now.stars; i < 3 && now.sum >= goals[i]; i++) { now.stars = i + 1; draw(d => { const at = d.star(i); Fx.burst(...at, 16, ['#ffdf5e', '#fff6c4', '#ff8fc0'], ['star'], .8); }); setTimeout(() => { if (mine()) Sound.play('join', me.cat); }, 120); feel('love', 900); }
    if (best && !now.beaten && now.sum > best) { now.beaten = true; draw(d => d.beat()); Sound.play('crash'); }
  }
  let i = 0;
  function step() {
    if (i >= list.length - 1) return hush();
    add(list[i++], false); Sound.heat(i / list.length > .6 ? 2 : 1); later(pace, step);
  }
  // A breath before the finest word.
  function hush() {
    Sound.heat(0); if (list.length < 3) return later(250, () => { add(list.at(-1), true); later(1500, verdict); });
    Sound.play('roll', 1.3); feel('shock', 1400, false); now.text = T('And your finest word…'); say(now.text); draw(d => d.say(now.text));
    later(1400, () => { add(list.at(-1), true); draw(d => d.shake()); later(1700, verdict); });
  }
  async function verdict() {
    const { stars, beaten } = now, won = beaten || stars === 3 || (r.kind === 'daily' && stars > 0);
    now.told = true; now.text = beaten ? T('New best!') : T(verdicts[stars]); say(now.text); scene('party', 'none'); await drawHall(hallPage.model()); if (!mine()) return; draw(d => d.slam());
    feel(won || stars > 1 ? 'love' : 'happy', 5000);
    if (won) { Sound.play('crash'); setTimeout(() => { if (mine()) Sound.play('air', me.cat); }, 350); Fx.confetti(110); Fx.cannon(-1, 36); Fx.cannon(1, 36); } else if (stars) { Sound.play('go'); Fx.confetti(stars * 25); } else Sound.play('love', me.cat);
    later(won ? 4400 : 2200, close);
  }
}
