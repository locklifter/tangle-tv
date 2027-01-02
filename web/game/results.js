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
async function openMeaning(b) {
  const w = wordOf(b), l = Core.lang(), box = $('#meaning'), list = tellable(), i = list.indexOf(b), arrow = (d, name, path) => `<button class="icon" data-act="${d}" aria-label="${T(name)}" title="${T(name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  // On a phone the panel covers the board, so the word's path is drawn on a small one beside its meaning.
  const from = b.dataset.word && !Net.tv && innerWidth <= 760 && $('[data-reveal]'), { letters, size } = from ? JSON.parse(from.dataset.reveal) : {}, path = from ? Core.pathFor(letters, size, w) || [] : [], mini = path.length ? `<div class="miniboard">${board(letters, size)}</div>` : '';
  const shown = [...Core.show(w, l)], turn = list.length > 1 ? `<div class="turnword">${arrow('wordbefore', 'Previous word', 'M15 5l-7 7 7 7')}${arrow('wordafter', 'Next word', 'M9 5l7 7-7 7')}</div>` : '';
  const paint = html => { box.innerHTML = `<h2 class="felted ${tone(shown)}" style="--n:${shown.length}">${shown.map(c => `<u>${esc(c)}</u>`).join('')}</h2>${arrow('meaningdone', 'Close', 'M6 6l12 12M18 6L6 18')}<div class="inside">${mini || turn ? `<div class="wordside">${mini}${turn}</div>` : ''}<div class="senses">${html}</div></div>`; if (mini) trace($('.board', box), path, size); };
  box.dataset.at = i; paint(`<p class="soft">${T('Looking it up…')}</p>`); box.hidden = false; document.body.classList.add('reading');
  let html; const site = `https://${l}.wiktionary.org/wiki/${encodeURIComponent(Core.show(w, l))}`, link = Net.tv ? '' : `<p><a href="${site}" target="_blank" rel="noopener noreferrer">${T('Look it up in Wiktionary')}</a></p>`;
  try {
    const found = await meaningOf(w, l);
    html = found.length ? found.map(([name, kind, ...senses]) => `<h3>${esc(name)} <small>${esc(kind)}</small></h3><ol class="${senses.length > 1 ? '' : 'one'}">${senses.slice(0, 2).map(s => `<li>${esc(s)}</li>`).join('')}</ol>${senses.length > 2 ? `<details><summary>${T('More')}</summary><ol start="3">${senses.slice(2).map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>` : ''}`).join('') + `<p class="soft source">${l === 'fr' ? T('Meanings from French Wiktionary, CC BY-SA 4.0, shortened') : T('Meanings from WordNet and Webster’s 1913, shortened')}</p>` : `<p>${T('This word counts, but its meaning is not in our dictionary.')}</p>${link}`;
  } catch { html = `<p>${T('The meaning didn’t load. Check your connection.')}</p>${link}`; }
  if (!box.hidden && +box.dataset.at === i && $('h2', box).textContent === Core.show(w, l)) paint(html);
}
function closeMeaning() { $('#meaning').hidden = true; $('#meaning').innerHTML = ''; document.body.classList.remove('reading'); }
function nextWord(by) { const list = tellable(); if (list.length) list[(+$('#meaning').dataset.at + by + list.length) % list.length].click(); }
new MutationObserver(() => { if (!$('#meaning').hidden && !tellable().length) closeMeaning(); }).observe(app, { childList: true });

/* ---------- Results of one round ---------- */
function wordButtons(list, shared = null, strike = false, hide = false, rule = null) {
  return list.map(w => { const star = rule?.special && Core.boosted(rule, w) || !!rule?.au?.includes(w), base = Core.points(w), p = Core.worth(w, shared, strike, star ? 1 : 0), twice = shared && !shared.has(w); return `<button data-word="${esc(w)}" aria-pressed="false" class="${!hide && !p ? 'dead' : tone(w) + (twice && !hide ? ' twice' : '')}">${word(w)}${hide ? '' : `<i>${star && p ? '<em>★</em> ' : ''}${p > base ? `<em>${base} × ${p / base} =</em> ` : ''}${p}</i>`}</button>`; }).join('');
}
const byValue = (a, b) => b.length - a.length || (a < b ? -1 : 1);
// shared: words found by more than one player, or null when one person played.
// hide: leave out the points.
// others: the words of everyone else in the party, once the round has been counted. One list at a time, chosen by a head.
let lists = null;
const listOf = who => { const { mine, others, shared, strike, hide, rule } = lists, x = others.find(o => o.pid === who), got = x ? x.words : mine, own = new Set(mine);
  return `<h3>${x ? got.length ? T('Words of {0}', esc(x.name)) : T('{0} found no words this time', esc(x.name)) : got.length ? T('You found') : T('You found no words this time')}</h3><div class="words ${x ? 'theirs' : ''}">${wordButtons([...got].sort(byValue), shared, strike, hide, x ? { ...rule, au: x.au } : rule).replace(/<button data-word="([a-z]+)"/g, (b, w) => x && own.has(w) ? b + ' data-also' : b)}</div>${x && got.some(w => own.has(w)) ? `<p class="soft">${T('A check marks the words you found too.')}</p>` : ''}`; };
function othersOf(g) {
  const key = `${g.t0}:${g.round}`; if (party.heard?.key !== key) party.heard = { key, by: {} };
  for (const [pid, p] of players()) if (pid !== me.pid && p.r === g.round && typeof p.words === 'string') party.heard.by[pid] = { pid, name: clean(p.name) || T('Player'), words: [...new Set(p.words.slice(0, 2000).split(','))].filter(w => /^[a-z]{3,25}$/.test(w)), au: String(p.au || '').slice(0, 600).split(',') };
  return g.seats.map((pid, i) => party.heard.by[pid] && { ...party.heard.by[pid], cat: Math.round(num(g.cats[i], 0, Art.cats.length - 1, 0)) }).filter(Boolean);
}
function boardAndWords(letters, size, mine, shared, strike, hide, rule = null, others = []) {
  lists = { mine, others, shared, strike, hide, rule };
  const tab = (pid, cat, name, n) => `<button data-act="whose" data-v="${esc(pid)}" aria-pressed="${!pid}">${Art.head(cat, 'happy')}<span>${name}</span><b>${n}</b></button>`;
  const twice = !hide && shared && mine.some(w => !shared.has(w)), dead = !hide && shared && strike && mine.some(w => shared.has(w));
  const got = new Set([...mine, ...others.flatMap(o => o.words)]), missed = Core.suggest(letters, size).filter(w => !got.has(w)).sort(byValue);
  return `<div class="stack"><div class="revealbox" data-reveal='${esc(JSON.stringify({ letters, size }))}'>${board(letters, size, [], '', rule?.gold)}</div><p class="soft" style="text-align:center;color:inherit">${T('Tap a word to see its path and what it means.')}</p></div>
    <div class="panel stack">${others.length ? `<div class="whose" role="group" aria-label="${T('Words of the round')}">${tab('', myCat(), T('You'), mine.length)}${others.map(o => tab(o.pid, o.cat, esc(o.name), o.words.length)).join('')}</div>` : ''}<div class="wholist stack">${listOf('')}</div>
    ${twice ? `<p class="soft">${T('Words that only you found count double.')}</p>` : ''}
    ${dead ? `<p class="soft">${T('Crossed-out words were found by someone else too, so they score nothing.')}</p>` : ''}
    ${rule?.quest ? '' : `<h3>${T('{0} left behind', plural(missed.length, 'everyday word'))}</h3><div class="words">${wordButtons(missed.slice(0, 40), null, false, hide)}</div>`}</div>`; // an adventure board can be played again, so what was missed stays a secret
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
  const mine = r.w.map(w => w[0]); app.innerHTML = `<div class="stack soloboard"><button class="btn line" data-act="from-board">${T('Back')}</button><p class="boardsum">${T('{0}, including {1} of {2} everyday words on the board.', plural(mine.length, 'word'), r.common[0], r.common[1])}</p>
    ${standing1?.id === r.id ? standing1.others : ''}<div class="two top">${boardAndWords(r.letters, r.size, mine, null)}</div></div>`; if (!same) scrollTo(0, 0);
}

/* ---------- The end of a round for one player ----------
   The words come back one at a time, traced on the board, while the score winds a yarn past three stars and the best
   score so far. The finest word is kept for last, then comes the verdict. */
// A padded, knitted star; one that is missing leaves a stitched empty place.
const STAR = 'M0-10.200C1.400-10.200 2.700-5.400 3.900-4.500S10.300-3.900 10.700-2.600 6.800 1.300 6.300 2.700 7.700 8.600 6.600 9.400 1.500 6.700 0 6.700-5.500 10.200-6.600 9.400-5.800 4.100-6.300 2.700-11.100-1.300-10.700-2.600-5.100-3.600-3.900-4.500-1.400-10.200 0-10.200z';
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="plg" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="#ffe98f"/><stop offset=".55" stop-color="#ffc93f"/><stop offset="1" stop-color="#e99a1c"/></radialGradient><pattern id="plk" width="2.600" height="2.200" patternUnits="userSpaceOnUse"><path d="M0 .3L1.300 1.500L2.600 .3" fill="none" stroke="#a96404" stroke-width=".5" opacity=".42"/></pattern></defs></svg>');
const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="-14 -14 28 28" aria-hidden="true"><g class="off" transform="scale(1.120)"><path d="${STAR}" class="o1"/><path d="${STAR}" class="o2"/></g><g class="lit" transform="scale(1.120)"><path d="${STAR}" transform="translate(0 1.500)" fill="#a5620c" stroke="#a5620c" stroke-width="2.400"/><path d="${STAR}" fill="url(#plg)" stroke="#f2ab2b" stroke-width="2.200"/><path d="${STAR}" fill="url(#plk)"/><path d="${STAR}" transform="scale(.84)" fill="none" stroke="#fff6d8" stroke-width=".95" stroke-dasharray="1.900 1.300" stroke-linecap="round"/><path d="M-1.800-6.300C-2.400-4.500-3-3.500-4.800-3.100" stroke="#fff" stroke-width="1.300" fill="none" stroke-linecap="round" opacity=".75"/></g></svg>`;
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
