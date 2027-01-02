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
let shown = null;
function results(r, again) {
  endShow();
  if (veiled('party', 'results', () => results(r, again))) return;
  Core.use(langOf(r)); view = 'results'; shown = r; scene('party', 'results');
  const same = records().filter(x => x.kind === r.kind && langOf(x) === langOf(r) && x.size === r.size && x.secs === r.secs && x.id !== r.id);
  const best = same.length ? Math.max(...same.map(x => x.score)) : null;
  const mine = r.w.map(w => w[0]);
  const s = r.kind === 'daily' ? Core.streak(records().filter(x => x.kind === 'daily').map(x => x.day), today()) : 0;
  const record1 = best !== null && r.score > best;
  const got = starsOf(r), top = [...mine].sort(byValue)[0], missed = Core.suggest(r.letters, r.size).filter(w => !mine.includes(w)).sort(byValue)[0];
  const card = (title, w, cls) => w ? `<button class="pick ${cls}" data-word="${esc(w)}" aria-pressed="false"><span>${title}</span><b class="tiles n${Math.min(7, w.length)}" style="--n:${w.length}">${[...word(w).replace(/<[^>]+>/g, '')].map(c => `<u>${c}</u>`).join('')}</b></button>` : '', fig = (v, name, cls = '') => `<div class="${cls}"><b>${v}</b>${name}</div>`, won = Shop.of(r, me.pid);
  const news = s ? T('{0} in a row. Next puzzle tomorrow.', plural(s, 'day')) : best === null ? '' : record1 ? `<i>${T('New record!')}</i> ${T('Before: {0}', best)}` : T('Your best is {0}.', best);
  if (!again) setTimeout(() => { if (shown === r && view === 'results') mood($('.bigcat .cat'), !r.score ? 'sad' : record1 ? 'love' : 'happy', 4000); }, 300);
  app.innerHTML = `<div class="stack"><div class="waitroom endpage soloend topline ${r.kind === 'daily' ? 'dayend' : ''}"><div class="stars" role="img" aria-label="${T('{0} of 3 stars', got)}">${[1, 2, 3].map(n => star(n <= got)).join('')}</div>
      <div class="onspool ${spoolOf(me.look)}" style="--c:${Art.at(me.cat).scarf}"><div class="bigcat">${Art.cat(me.cat, 'idle', 0, me.look)}</div><div class="spool"><div class="nums">${figOf(r.score, 'point')}${figOf(mine.length, 'word')}${won ? fig('+' + won, Art.button(), 'coin') : ''}</div></div></div>
      ${news ? `<p class="verdict">${news}</p>` : ''}${r.kind === 'daily' && Store.saves ? '<div id="daystand"></div>' : ''}${top || missed ? `<div class="panel picks">${card(T('Your finest word'), top, 'best')}${card(T('The one that got away'), missed, 'lost')}</div>` : ''}
      <div class="again ${r.kind === 'daily' ? 'day' : ''}">${r.kind === 'daily' ? `<button class="btn line" data-act="copy">${T('Copy result')}</button><button class="btn hot" data-act="solo">${T('Play solo')}</button>` : `<button class="btn line" data-act="solo" aria-label="${T('Settings')}">${Art.icon('list')}</button><button class="btn hot" data-act="solo-go">${T('Play again')}</button>`}<button class="btn line" data-act="to-board" aria-label="${T('See the board')}">${Art.icon('grid')}</button></div></div>
    <p class="boardsum">${T('{0}, including {1} of {2} everyday words on the board.', plural(mine.length, 'word'), r.common[0], r.common[1])}</p>
    ${r.kind === 'daily' && Store.saves ? '<div id="famday"></div>' : ''}<div class="two top">${boardAndWords(r.letters, r.size, mine, null)}</div></div>`;
  if (r.kind === 'daily') house.today(r);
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
  Core.use(langOf(r));
  const same = records().filter(x => x.kind === r.kind && langOf(x) === langOf(r) && x.size === r.size && x.secs === r.secs && x.id !== r.id), best = same.length ? Math.max(...same.map(x => x.score)) : 0;
  const goals = Core.goals(r.letters, r.size, r.secs), list = r.w.map(w => w[0]).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)), end = Math.max(goals[2], best) * 1.12;
  if (!list.length) return results(r);
  view = 'finale'; shown = r; scene('night', 'play'); endShow(); scrollTo(0, 0);
  const pace = Math.min(800, Math.max(150, 8000 / list.length)), at = n => Math.min(100, n / end * 100).toFixed(1);
  let sum = 0, stars = 0, beaten = false;
  const s = show = { timer: 0 }, later = (ms, f) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (show === s) f(); }, ms); };
  app.innerHTML = `<div class="finale"><div class="f-top"><div class="bigcat">${Art.cat(me.cat, 'happy', 0, me.look)}</div><div class="f-score"><span class="big sum">0</span><small>${plural(0, 'point').split(' ')[1]}</small></div></div>
    <div class="skein"><div class="track"><div class="wound" style="width:0%"><svg viewBox="0 0 100 100" aria-hidden="true"><image href="ball-pink.webp" width="100" height="100"/></svg></div></div>${goals.map(g => `<span class="goal" style="left:${at(g)}%">${star(false)}</span>`).join('')}${best ? `<span class="flag" style="left:${at(best)}%">${T('Best {0}', best)}</span>` : ''}</div>
    <div class="f-word" aria-live="polite"><p class="kick">${T('Let’s count your words')}</p></div>
    <div class="f-board">${board(r.letters, r.size)}</div>
    <button class="btn line" data-act="skip">${T('Skip')}</button></div>`; paintTabs();
  function add(w, last) {
    const svg = $('.board'), path = Core.pathFor(r.letters, r.size, w) || [], p = Core.points(w), cat = $('.f-top .cat');
    sum += p; trace(svg, path, r.size);
    $('.f-word').innerHTML = `${pop(Core.show(w).toUpperCase(), 'good')}<span class="big plus">+${p}</span>`;
    $('.sum').textContent = sum; $('.f-score small').textContent = plural(sum, 'point').split(' ')[1]; $('.wound').style.width = at(sum) + '%';
    Fx.anim($('.sum'), [{ transform: `scale(${last ? 1.7 : 1.3})` }, { transform: 'none' }], { duration: last ? 500 : 240 });
    if (last || pace > 450) Sound.play('word', fuss(w)); else Sound.play('score', Math.floor(sum / end * 12));
    if (path.length && (last || pace > 300)) { const [x, y] = Fx.mid(svg.querySelector(`[data-i="${path.at(-1)}"]`)); Fx.burst(x, y, last ? 26 : 5, undefined, last ? ['pom', 'star'] : ['pom', 'scrap'], last ? 1.1 : .6); fireworks(w.length, x, y, .7); }
    app.querySelectorAll('.goal').forEach((g, i) => {
      if (i < stars || sum < goals[i]) return;
      stars = i + 1; $('.star', g).classList.add('on'); Fx.anim(g, [{ transform: 'scale(2.6) rotate(-40deg)' }, { transform: 'none' }], { duration: 480 });
      const [x, y] = Fx.mid(g); Fx.burst(x, y, 16, ['#ffdf5e', '#fff6c4', '#ff8fc0'], ['star'], .8); setTimeout(() => { if (show === s) Sound.play('join', me.cat); }, 120); mood(cat, 'love', 900);
    });
    if (best && !beaten && sum > best) { beaten = true; $('.flag').classList.add('beaten'); $('.flag').textContent = T('New best!'); Fx.anim($('.flag'), [{ transform: 'scale(2)' }, { transform: 'none' }], { duration: 420 }); Sound.play('crash'); }
  }
  let i = 0;
  function step() {
    if (i >= list.length - 1) return hush();
    add(list[i++], false); Sound.heat(i / list.length > .6 ? 2 : 1); later(pace, step);
  }
  // A breath before the finest word.
  function hush() {
    trace($('.board'), [], r.size); Sound.heat(0);
    if (list.length < 3) return later(250, () => { add(list.at(-1), true); later(1500, verdict); });
    Sound.play('roll', 1.3); mood($('.f-top .cat'), 'shock', 1400, false);
    $('.f-word').innerHTML = `<p class="kick">${T('And your finest word…')}</p>`;
    later(1400, () => { add(list.at(-1), true); Fx.shake(app, 6); later(1700, verdict); });
  }
  function verdict() {
    const won = beaten || stars === 3 || (r.kind === 'daily' && stars > 0);
    scene('party', 'none'); trace($('.board'), [], r.size); $('.finale').classList.add('told'); paintTabs();
    $('.f-word').innerHTML = `<h1 class="slam">${beaten ? T('New best!') : T(verdicts[stars])}</h1>`;
    mood($('.f-top .cat'), won || stars > 1 ? 'love' : 'happy', 5000);
    if (won) { Sound.play('crash'); setTimeout(() => { if (show === s) Sound.play('air', me.cat); }, 350); Fx.confetti(110); Fx.cannon(-1, 36); Fx.cannon(1, 36); } else if (stars) { Sound.play('go'); Fx.confetti(stars * 25); } else Sound.play('love', me.cat);
    later(won ? 4400 : 2200, close);
  }
  const close = () => results(r);
  s.skip = close;
  later(900, step);
}
