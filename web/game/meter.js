// The little sign in a corner that says how many images a second are shown, turned on in the settings of each device
// (Jonathan, 2027-01-01). A tool, not a part of the game's display: it stays a piece of page, so that it works over every
// screen, drawn or not. Off, it costs nothing.
// On a drawn screen it counts the images the stage really drew; elsewhere, what the browser shows. The pause is the longest
// wait between two images, held for five seconds so that there is time to read it. A phone that draws less because nothing
// much moves says so: that is wanted (`thrifty` in knit.js), not a drop.
const Meter = (() => {
  let on = false, el = null, asked = 0, was = 0, since = 0, n = 0, drawn = 0, busy = 0, waits = [];
  const say = t => {
    const s = t - since, stage = document.body.classList.contains('drawn'), fps = Math.round(1000 * n / s), mine = Math.round(1000 * drawn / s), rest = stage && mine < fps * .9 && busy < drawn * .5 + 1;
    waits = waits.filter(w => t - w.t < 5000); const worst = Math.round(Math.max(0, ...waits.map(w => w.ms))), shown = stage && !rest ? mine : fps;
    el.className = rest ? 'rest' : shown < 45 ? 'bad' : shown < 55 ? 'low' : ''; el.classList.toggle('late', worst > 50);
    el.innerHTML = `<b>${stage ? mine : fps}</b> ${rest ? T('at rest') : 'fps'} <i>${T('pause {0} ms', worst)}</i>`; since = t; n = drawn = busy = 0;
  };
  const look = t => { asked = requestAnimationFrame(look); const gap = was ? t - was : 0; was = t; if (!gap || gap > 2000) { since = t; n = drawn = busy = 0; return; } n++; if (gap > 20) waits.push({ t, ms: gap }); else if (!waits.length || waits.at(-1).ms < gap) waits.push({ t, ms: gap }); if (t - since >= 500) say(t); }; // more than 2 s: another app was in front
  const set = v => { on = v; Local.set('fps', v); cancelAnimationFrame(asked); was = 0; waits = []; if (!v) { el?.remove(); el = null; return; } el ||= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'meter' })); el.setAttribute('aria-hidden', 'true'); asked = requestAnimationFrame(look); };
  return { get on() { return on; }, set, image(moving) { drawn++; if (moving) busy++; } }; // image: the stage drew one
})();
if (Local.get('fps', false)) Meter.set(true);
