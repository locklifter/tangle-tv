// The TV app. Its remote has only arrows, OK and Back: the app passes those keys to Remote.key.
// The arrows move to the nearest button in that direction, and there is always one button chosen.
const Remote = (() => {
  if (!window.TANGLE_SERVER?.tv) return null;
  document.body.classList.add('tvbox');
  const app = document.getElementById('app'), sure = document.createElement('div');
  sure.className = 'sure'; sure.setAttribute('role', 'status'); sure.hidden = true; document.body.append(sure);
  let last = '', moved = false, asked = 0, scene = '';
  // During a party the header's page links are left out, because they would end it.
  const mixer = document.getElementById('mixer');
  const all = () => [...(!mixer.hidden ? mixer.querySelectorAll('button') : document.querySelectorAll(Playing().party ? 'header nav button, #app button, #app input' : 'header button, #app button, #app input'))].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
  // Screens are drawn again while people join, so a button is remembered by what it does.
  const name = b => { const seg = b.closest('[data-seg]')?.dataset.seg || ''; if (b.dataset.turn) return seg + b.dataset.turn; return seg + '|' + ['act', 'go', 'v', 'word', 'mean', 'cat', 'kind', 'light', 'place', 'page', 'num'].map(k => b.dataset[k] ?? '').join('|') + '|' + b.id; };
  const chosen = () => { const b = document.activeElement; return b && b !== document.body && b.offsetParent && !b.disabled ? b : null; };
  function choose(b) { if (!b) return; b.focus({ preventScroll: true }); last = name(b); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  let rules = false;
  function settle() {
    if (!mixer.hidden) { if (!mixer.contains(chosen())) choose(all()[1]); return; }
    const now = String(app.firstElementChild?.className).replace(' full', '') + document.body.dataset.stage;
    if (now !== scene) { scene = now; moved = false; }
    // The options open on their first choice, and closing them comes back to the button that opened them.
    const box = app.querySelector('.gamecards'), was = rules; rules = !!box;
    if (box && !was) { moved = true; return choose(box.querySelector('[aria-pressed=true]')); }
    if (!box && was && app.querySelector('[data-act=tune]')) { moved = true; return choose(app.querySelector('[data-act=tune]')); }
    if (moved && chosen()) return;
    const list = all().filter(b => app.contains(b));
    choose((moved && list.find(b => name(b) === last)) || list.find(b => b.matches('.stats .faces [aria-pressed=true], .house .pages [aria-pressed=true]')) || list.find(b => b.matches('.btn.hot')) || list.find(b => b.matches('.btn:not([data-act=leave], [data-act=direct])')) || list[0]);
  }
  function move(dir) {
    const from = chosen(); if (!from) return settle();
    const a = from.getBoundingClientRect(), across = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
    let best = null, least = Infinity;
    for (const b of all()) {
      if (b === from) continue;
      const r = b.getBoundingClientRect();
      const ahead = across ? sign * ((r.left + r.right) - (a.left + a.right)) / 2 : sign * ((r.top + r.bottom) - (a.top + a.bottom)) / 2;
      const gap = across ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right);
      if (ahead < 6 || (across && gap > 0 && ahead < gap)) continue;
      const off = across ? Math.abs((r.top + r.bottom) - (a.top + a.bottom)) / 2 : Math.abs((r.left + r.right) - (a.left + a.right)) / 2;
      const far = ahead + gap * 1.5 + off * .2 + (across && gap > 0 ? 3000 : 0); // left and right stay in the row while it goes on
      if (far < least) { least = far; best = b; }
    }
    // A long page, such as the statistics, scrolls when the next button is far away or there is none.
    const page = document.scrollingElement, next = best?.getBoundingClientRect();
    const more = sign > 0 ? page.scrollHeight - innerHeight - page.scrollTop > 4 : page.scrollTop > 4;
    if (!across && more && (!best || next.top > innerHeight * 1.3 || next.bottom < -innerHeight * .3)) return page.scrollBy({ top: sign * innerHeight * .6, behavior: 'smooth' });
    if (best) { moved = true; choose(best); Sound.play('letter', 0); }
  }
  // Leaving a party takes two presses, so that a stray one does not end the game for everyone.
  let how = '';
  function twice(by, text) {
    if (!Playing().party || (how === by && Date.now() - asked < 4000)) { asked = 0; sure.hidden = true; return false; }
    how = by; asked = Date.now(); sure.textContent = text; sure.hidden = false; clearTimeout(sure.timer); sure.timer = setTimeout(() => { sure.hidden = true; }, 3500); return true;
  }
  function back() {
    if (!mixer.hidden) { mixer.querySelector('[data-act=mixed]').click(); return 'closed'; }
    if (!document.getElementById('meaning').hidden) { document.querySelector('#meaning [data-act=meaningdone]').click(); return 'closed'; }
    if (Playing().view === 'stats' && app.querySelector('[data-num=back]')) { app.querySelector('[data-num=back]').click(); return 'closed'; }
    if (Playing().view === 'home') return 'exit';
    if (app.querySelector('.gamecards')) { app.querySelector('[data-act=tune]').click(); return 'closed'; }
    if (twice('back', T('Press Back again to leave the party'))) return 'asked';
    document.querySelector('header [data-go=home]').click(); return 'home';
  }
  function key(k) {
    Sound.unlock();
    if (k === 'back') return back();
    if (k === 'ok') { const b = chosen(); if (b?.dataset.act === 'skip' && twice('skip', T('Press OK again to skip to the winner'))) return 'asked'; if (b?.dataset.act === 'leave' && twice('ok', T('Press OK again to end the party'))) return 'asked'; if (b) { moved = true; b.click(); } settle(); return 'ok'; }
    move(k); return 'moved';
  }
  new MutationObserver(settle).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  /* ---------- New versions of the app ---------- */
  const App = window.TangleApp, can = !!App?.canUpdate();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let news = { state: '' };
  function version() {
    if (!App) return '';
    const button = (act, text, cls = 'line') => `<button class="btn ${cls}" data-act="${act}">${text}</button>`, now = `<span>${T('Version {0}', App.version())}</span>`, { state, percent } = news, name = esc(news.name || '');
    if (!can) return now;
    if (state === 'looking') return `${now}<span>${T('Looking for a new version…')}</span>`;
    if (state === 'found') return `${button('app-update', T('Install version {0}', name), '')}<span>${esc(news[document.documentElement.lang] || news.en || '')}</span>`;
    if (state === 'loading') return `<span>${T('Downloading version {0}: {1}%', name, percent)}</span>`;
    if (state === 'installing') return `<span>${T('Tangle closes while it updates. Open it again after.')}</span>`;
    if (state === 'failed') return `${button('app-update', T('Try again'))}<span>${name === 'no' ? T('The update was not installed.') : T('The update did not work.')}</span>`;
    return `${now}${button('app-look', T('Look for a new version'))}${state === 'latest' ? `<span>${T('You have the latest one.')}</span>` : state === 'unknown' ? `<span>${T('No answer. Check the internet connection.')}</span>` : ''}`;
  }
  function show(n) { const was = document.activeElement?.closest?.('#version'), box = document.getElementById('version'); news = n; if (box) { box.innerHTML = version(); if (was) choose(box.querySelector('button')); settle(); } }
  function look() { show({ state: 'looking' }); App.look(); }
  function update() { show({ ...news, state: 'loading', name: news.name === 'no' ? '' : news.name || '', percent: 0 }); App.update(); }
  if (can) setTimeout(() => App.look(), 3000);
  // Before a party the app checks that the website answers. It then answers here, or opens the game from the right place.
  let ready = null;
  const place = then => App?.place ? new Promise(r => { ready = r; setTimeout(r, 8000); App.place(then); }) : null;
  // Some phones cannot find the website, for example with a VPN. The TV's own address works for them.
  const direct = App?.direct && (() => { if (Playing().seats && twice('direct', T('Press OK again. Everyone will scan a new code.'))) return; App.direct(); });
  return { place, placed: () => ready?.(), direct, key, version, look, update, news: n => show(n), sleep: quiet => Sound.sleep(quiet) };
})();
if (Remote) { window.Remote = Remote; Remote.news({ state: '' }); } // the front page may already be drawn
