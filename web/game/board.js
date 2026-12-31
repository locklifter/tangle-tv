// Draws a board and the yarn on its letters.
/* ---------- Board drawing ---------- */
function board(letters, size, path = [], cls = '', gold = -1) {
  const tile = (l, i) => { const x = i % size, y = Math.floor(i / size); return `<g data-i="${i}" class="tile ${path.includes(i) ? 'on' : ''} ${i === gold ? 'gold' : ''}" style="--i:${i};transform-origin:${x + .5}px ${y + .5}px"><rect class="drop" x="${x + .06}" y="${y + .1}" width=".88" height=".9" rx=".24"/>${Art.tile(i, x + .5, y + .49)}${i === gold ? `<rect class="ring" x="${x + .07}" y="${y + .06}" width=".86" height=".86" rx=".24"/><path class="spark" d="M${x + .84} ${y + .02}q.03 .13 .16 .16q-.13 .03 -.16 .16q-.03 -.13 -.16 -.16q.13 -.03 .16 -.16z"/>` : ''}</g>`; };
  const text = (l, i) => `<g data-t="${i}" class="glyph ${path.includes(i) ? 'on' : ''}" style="--i:${i};transform-origin:${i % size + .5}px ${Math.floor(i / size) + .5}px">${Art.glyph(l === 'qu' ? 'Qu' : l.toUpperCase(), i % size + .5, Math.floor(i / size) + .49)}</g>`;
  const pts = points(path, size), w = size + .36;
  return `<svg class="board ${cls} ${Art.skinned()}" viewBox="-.18 -.18 ${w} ${w + .06}" role="img" aria-label="${T('Letters: {0}', letters.join(' '))}">
    ${Art.tray(size)}${letters.map(tile).join('')}<g class="strand"><polyline class="yshade" points="${pts}"/><polyline class="yarn" points="${pts}"/><g class="wool">${Art.yarn(centres(path, size))}</g></g>${letters.map(text).join('')}</svg>`;
}
const centres = (path, size) => path.map(i => [i % size + .5, Math.floor(i / size) + .5]);
const points = (path, size) => path.map(i => `${i % size + .5},${Math.floor(i / size) + .5}`).join(' ');
function trace(svg, path, size, tip) {
  const p = points(path, size) + (tip && path.length ? ` ${tip[0].toFixed(2)},${tip[1].toFixed(2)}` : '');
  svg.querySelectorAll('.strand polyline').forEach(l => l.setAttribute('points', p));
  svg.querySelector('.strand .wool').innerHTML = Art.yarn(centres(path, size), tip);
  svg.querySelectorAll('[data-i]').forEach(g => g.classList.toggle('on', path.includes(+g.dataset.i)));
  svg.querySelectorAll('[data-t]').forEach(g => g.classList.toggle('on', path.includes(+g.dataset.t)));
}
// When a word is let go its yarn is either reeled in or falls off the board.
function release(svg, path, good) {
  if (path.length < 2) return;
  const g = svg.querySelector('.strand').cloneNode(true); g.classList.add('ghost', good === 'dupe' ? 'dupe' : good ? 'good' : 'bad');
  if (good === 'dupe') good = false;
  g.querySelectorAll('polyline').forEach(l => { l.setAttribute('points', points(path, Math.sqrt(svg.querySelectorAll('[data-i]').length))); l.setAttribute('pathLength', 1); });
  if (!good) g.querySelector('.wool').innerHTML = Art.yarn(centres(path, Math.sqrt(svg.querySelectorAll('[data-i]').length)));
  svg.querySelector('.strand').before(g); setTimeout(() => g.remove(), g.classList.contains('dupe') ? 1000 : 520);
  path.forEach((i, k) => { const t = svg.querySelector(`[data-i="${i}"]`), l = svg.querySelector(`[data-t="${i}"]`); [t, l].forEach(e => Fx.anim(e, good ? [{ transform: 'none' }, { transform: 'scale(1.16) rotate(4deg)' }, { transform: 'none' }] : [0, -.05, .05, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: good ? 300 : 220, delay: good ? k * 35 : 0, easing: 'ease-out' })); });
}
