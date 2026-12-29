// Everything you see: knitted cats, crowns, felt letters, yarn and the room.
// The pictures are knitted stitch by stitch by the drawing scripts and packed in .webp sheets; sprites.js says where each part sits.
// Cats stay in separate parts (tail, body, head, eyes, mouth, crown) so that they can move.
const Art = (() => {
  // The scarf colour is the player's colour. Eyes and mouth are sewn in dark or light thread, whichever shows on the coat.
  const cats = [
    { name: 'Marmalade', scarf: '#63c5b5', eyes: 'd', mouth: 'd' },
    { name: 'Inky', scarf: '#ff93a8', eyes: 'l', mouth: 'l' },
    { name: 'Cloud', scarf: '#b79af0', eyes: 'd', mouth: 'd' },
    { name: 'Smoke', scarf: '#ff9d7e', eyes: 'd', mouth: 'd' },
    { name: 'Patches', scarf: '#7fb0f0', eyes: 'd', mouth: 'd' },
    { name: 'Mocha', scarf: '#f58fbd', eyes: 'd', mouth: 'l' },
    { name: 'Domino', scarf: '#ffcf5c', eyes: 'l', mouth: 'd' },
    { name: 'Biscuit', scarf: '#8fcb86', eyes: 'd', mouth: 'd' },
    // The dogs. Their pictures have the same parts as the cats', plus a nose and a tongue.
    { name: 'Honey', scarf: '#e8606b', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Pretzel', scarf: '#4aa8e0', eyes: 'l', mouth: 'd', dog: true },
    { name: 'Freckles', scarf: '#f08a3c', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Frost', scarf: '#5b7be0', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Toast', scarf: '#3fae7c', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Bubbles', scarf: '#a65cc4', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Maple', scarf: '#b9c840', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Truffle', scarf: '#e0559f', eyes: 'd', mouth: 'l', dog: true },
    { name: 'Velvet', scarf: '#2fa39a', eyes: 'd', mouth: 'd' },                 // a sphynx
    { name: 'Sausage', scarf: '#e0484a', eyes: 'l', mouth: 'd', dog: true },  // a dachshund
  ];
  // The order they are shown in: first the cats, then the dogs. Their numbers never change, because results remember them.
  const order = [...cats.keys()].sort((a, b) => !!cats[a].dog - !!cats[b].dog || a - b);
  const index = i => ((i | 0) % cats.length + cats.length) % cats.length, at = i => cats[index(i)];
  const wools = ['#ffab91', '#ffd985', '#8fd3b6', '#ffa5bd', '#9fd0f3', '#c3b5f2'];

  // One part of a sheet, placed where it was drawn, or moved by dx, dy.
  function part(sheet, name, dx = 0, dy = 0) {
    const [W, H, all] = Sprites[sheet], [x, y, w, h, sx, sy, sw, sh] = all[name];
    return `<svg x="${+(x + dx).toFixed(3)}" y="${+(y + dy).toFixed(3)}" width="${w}" height="${h}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none"><image href="${sheet}.webp" width="${W}" height="${H}"/></svg>`;
  }
  const f = name => part('faces', name);

  /* ---------- Cats ---------- */
  // Every mood's eyes and mouth are in the drawing; CSS shows the ones named by data-mood.
  function face(i) {
    const { eyes: e, mouth: m, dog } = at(i), lick = dog ? part('cat' + index(i), 'tongue') : '', eyes = `<g class="lids">${part('cat' + index(i), 'eyes')}</g>`, tear = f('tear');
    const moods = {
      idle: eyes + f('calm' + m), happy: f('up' + e) + f('smile' + m) + lick, love: f('hearts') + f('smile' + m) + lick,
      laugh: f('up' + e) + f('laugh' + m) + tear + `<g transform="translate(120) scale(-1 1)">${tear}</g>`,
      shock: f('wide') + f('oh'), angry: eyes + f('cross' + e) + f('frown' + m), sad: eyes + f('worry' + e) + f('frown' + m) + tear,
      sleep: f('down' + e) + f('calm' + m),
    };
    return Object.entries(moods).map(([k, v]) => `<g class="m m-${k}">${v}</g>`).join('') + (dog ? part('cat' + index(i), 'nose') : f('nose'));
  }
  // look: what the companion wears, as [hat, glasses, neck], each a number or 0 (see wear.js).
  const worn = (look, slot, x, y) => { const name = 'hgn'[slot] + (look?.[slot] || 0); return Sprites.wear[2][name] ? `<g class="worn w${'hgn'[slot]}" transform="translate(${x} ${y})${slot ? '' : ' scale(.94)'}">${part('wear', name)}</g>` : ''; };
  const headArt = (i, tuft, look = null, hats = true) => { const top = hats ? worn(look, 0, 60, 26) : ''; return `<g class="head">${part('cat' + index(i), 'head')}${tuft && !top ? part('cat' + index(i), 'tuft') : ''}${face(i)}${worn(look, 1, 60, 66)}${top}</g>`; };
  function cat(i, mood = 'idle', wins = 0, look = null) {
    const s = 'cat' + index(i), behind = look?.[2] === 8 || look?.[2] === 9; // the cape and the wings are on the back
    return `<svg class="cat" data-mood="${mood}" viewBox="0 0 120 140" overflow="visible" aria-hidden="true"><ellipse class="ground" cx="62" cy="136" rx="50" ry="6"/>
      <g class="bob">${behind ? worn(look, 2, 60, 98) : ''}<g class="tail">${part(s, 'tail')}</g>${part(s, 'body')}${behind ? '' : worn(look, 2, 60, 98)}${headArt(i, !wins, look, !wins)}${wins ? hat(wins) : ''}</g></svg>`;
  }
  const head = (i, mood, look = null) => `<svg class="cat headonly" data-mood="${mood}" viewBox="1 5 118 95" aria-hidden="true">${headArt(i, true, look, false)}</svg>`;

  /* ---------- Crowns ---------- */
  // Drawn from the middle of the lower edge. The crown gets richer with each win in a row.
  const crownNames = ['', 'Wool crown', 'Silver crown', 'Golden crown', 'Jewelled crown', 'Royal crown', 'Legendary crown'];
  const crownLevel = wins => wins < 1 ? 0 : wins < 6 ? wins : wins < 7 ? 5 : 6;
  const twinkle = (x, y, r, i) => `<path class="twinkle" style="--i:${i}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff"/>`;
  const glints = { 3: [[-13, -32, 6]], 4: [[13, -36, 7], [-29, -26, 6]], 5: [[0, -48, 9], [-22, -24, 6]], 6: [[-30, -38, 8], [2, -52, 11], [28, -30, 7]] };
  function crown(wins) {
    const n = crownLevel(wins); if (!n) return '';
    return `<g class="crownart c${n}">${n === 6 ? `<g class="halo">${part('crowns', 'halo')}</g>` : ''}${part('crowns', 'c' + n)}${(glints[n] || []).map((g, i) => twinkle(...g, i)).join('')}</g>`;
  }
  const hatSize = wins => .84 + crownLevel(wins) * .035;
  const hat = wins => `<g class="hat" transform="translate(60 27) scale(${hatSize(wins).toFixed(3)})">${crown(wins)}</g>`; // the crown where it sits on a cat
  const crownIcon = wins => wins < 1 ? '' : `<svg class="crownicon" viewBox="-62 -76 124 88" aria-hidden="true">${crown(wins)}</svg>`;

  /* ---------- Letters, board and yarn ---------- */
  // One letter is one unit wide. The day room has teal letters and coral yarn, the evening room purple letters and pink yarn.
  const day = () => document.body.dataset.scene === 'day', sheet = () => day() ? 'tiles-day' : 'tiles-night';
  const ball = () => part('balls', day() ? 'b0' : 'b3'); // a wound ball of yarn, 100 by 100
  const tray = size => `<image class="tray" href="tray${size}${day() ? 'd' : 'n'}.webp" x="-.26" y="-.26" width="${size + .52}" height="${size + .52}"/>`;
  const tile = (i, x, y) => `<g class="plain">${part(sheet(), 'abc'[i % 3], x, y)}</g><g class="lit">${part(sheet(), 'on', x, y)}</g>`;
  const glyph = (l, x, y) => part(sheet(), l, x, y);
  function yarn(points, tip) {
    const s = sheet(), out = [];
    points.slice(1).forEach(([x, y], k) => { const [a, b] = points[k]; out.push(`<g transform="translate(${a} ${b}) rotate(${Math.round(Math.atan2(y - b, x - a) * 180 / Math.PI)})">${part(s, x !== a && y !== b ? 'r2' : 'r1')}</g>`); });
    if (tip && points.length) {
      // The loose end is cut from the short strand to the length needed, with a pom-pom at the end.
      const [a, b] = points.at(-1), dx = tip[0] - a, dy = tip[1] - b, len = Math.min(1, Math.hypot(dx, dy)), [W, H, all] = Sprites[s], [x, y, w, h, sx, sy, sw, sh] = all.r1, k = (len - x) / w;
      out.push(`<g transform="translate(${a} ${b}) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)})"><svg x="${x}" y="${y}" width="${w * k}" height="${h}" viewBox="${sx} ${sy} ${sw * k} ${sh}" preserveAspectRatio="none"><image href="${s}.webp" width="${W}" height="${H}"/></svg></g>${part(s, 'tip', tip[0], tip[1])}`);
    }
    return out.join('');
  }
  function logo() {
    let x = 0; const letters = [...'Tangle'].map((l, i) => { const [ux, , w] = Sprites.logo[2][l + i], s = `<g class="letter" style="--i:${i}"><g transform="rotate(${(i - 2.5) * 2.4} ${x + w / 2} 0)">${part('logo', l + i, x - ux, Math.sin(i * 1.9) * .16)}</g></g>`; x += w - .28; return s; });
    return `<svg viewBox="-.1 -4.25 ${(x + .45).toFixed(2)} 6" aria-hidden="true">${letters.join('')}</svg>`;
  }

  /* ---------- The room ---------- */
  function garland(w, y, sag, n) {
    const p = i => { const t = i / n; return [w * t, y + Math.abs(Math.sin(t * Math.PI * 3)) * sag]; };
    const d = 'M' + Array.from({ length: 61 }, (_, i) => p(i / 60 * n).map(v => v.toFixed(1)).join(' ')).join('L');
    return `<path d="${d}" class="string"/><path d="${d}" class="string twisted"/>${Array.from({ length: n - 1 }, (_, i) => { const [x, py] = p(i + 1); return `<circle class="bulb" style="--i:${i % 5}" cx="${x}" cy="${py + 10}" r="74" fill="url(#bulb)"/><g transform="translate(${x} ${py + 9}) scale(27)">${part('bits', 'p' + i % 7)}</g>`; }).join('')}`;
  }
  // The room follows the seasons by itself (northern hemisphere).
  function season(d = new Date()) {
    const day = (d.getMonth() + 1) * 100 + d.getDate();
    return day >= 1201 || day <= 107 ? 'holidays' : day < 320 ? 'winter' : day < 621 ? 'spring' : day < 922 ? 'summer' : 'autumn';
  }
  function decor(tall, glass) {
    const now = season(), snowy = now === 'holidays' || now === 'winter', put = (n, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${part('season', n)}</g>`;
    const [x0, y0, x1, y1] = tall ? [420, 330, 890, 850] : [130, 120, 650, 650], [fx, fy, fk] = tall ? [745, 1640, 1.75] : [1625, 868, 2];
    const falling = { holidays: ['flake', 1.5], winter: ['flake', 1.5], autumn: ['leaf', .8, 'leaf2'] }[now];
    const air = falling ? Array.from({ length: 8 }, (_, i) => `<g class="fall" style="--i:${i}">${put(falling[2] && i % 2 ? falling[2] : falling[0], Math.round(x0 + 70 + (x1 - x0 - 140) * ((i * 3 % 8) + .5) / 8), y0 - 40, falling[1] * (.7 + i % 3 * .2))}</g>`).join('')
      : now === 'spring' || now === 'summer' ? [[.33, .5, .9], [.68, .6, .7]].map(([a, b, k], i) => `<g class="flutter" style="--i:${i}">${put('butterfly', x0 + a * (x1 - x0), y0 + b * (y1 - y0), k)}</g>`).join('') : '';
    // Snow lies on the three hills of the picture: these are the same waves as in room.py.
    const white = snowy ? [[.58, 34, 95, .4], [.71, 30, 120, 2.2], [.85, 20, 150, .9]].map(([a, b, f, ph]) => { let d = ''; for (let x = x0 - 10; x <= x1 + 12; x += 12) d += `${d ? 'L' : 'M'}${x} ${(y0 + a * (y1 - y0) + b * Math.sin((x - x0 + 95) / f + ph)).toFixed(1)}`; return `<path class="snowhill" d="${d}V${y1 + 20}H${x0 - 10}Z"/>`; }).join('') : '';
    const mid = (x0 + x1) / 2, sill = y1 + 4;
    const near = { holidays: put('fir', fx, fy, fk), winter: put('snowman', fx, fy, fk), spring: put('tulips', fx + 10, fy, fk * 1.05), summer: put('bucket', fx - 85, fy - 6, fk * .85) + put('beachball', fx + 45, fy + 8, fk * .95), autumn: put('gourd', fx - 95, fy - 8, fk * .8) + put('pumpkin', fx + 25, fy + 8, fk * 1.15) }[now];
    const onSill = { spring: put('tulips', mid - 95, sill, .8), summer: put('starfish', mid - 95, sill, 1.1), autumn: put('gourd', mid - 95, sill, .7) }[now] || '';
    return `${snowy ? glass(white) : ''}${glass(`<g class="air">${air}</g>`)}${snowy ? glass(put('snow', mid, y1 + 2, 2.1), true) : ''}${onSill}${near}`;
  }
  function room(tall, place = '') {
    const [w, h] = tall ? [1000, 1875] : [1920, 1080], shape = tall ? 'tall' : 'wide', [cx, cy, k] = tall ? [592, 440, .62] : [306, 232, .84], [sx, sy, sw, sh] = tall ? [420, 330, 470, 520] : [130, 120, 520, 530];
    // Each light is its own layer, so that changing the scene is only a fade between finished pictures.
    if (place) { const h = tall ? 1875 : 1080, w = tall ? 1000 : 1920; return `${['day', 'night', 'party'].map(n => `<div class="lay ${n}" style="background-image:url(place-${place}-${n === 'day' ? 'day' : 'night'}-${tall ? 'tall' : 'wide'}.webp)"></div>`).join('')}<svg class="garland" viewBox="0 0 ${w} 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><radialGradient id="bulb"><stop stop-color="#fff0b0" stop-opacity=".85"/><stop offset=".4" stop-color="#ffe49a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe49a" stop-opacity="0"/></radialGradient></defs>${garland(w, 26, 58, tall ? 9 : 17)}</svg>`; }
    const lay = name => `<div class="lay ${name}" style="background-image:url(room-${name}-${shape}.webp)"></div>`;
    // The cloud and the stars are outside: they only show through the two upper panes, between the curtains (see room.py).
    const mid = sx + sw / 2, low = sy + .47 * sh - 11, levels = Array.from({ length: 9 }, (_, i) => sy + (low - sy) * i / 8);
    const curtain = y => { const u = (y - sy + 62) / (sh + 107); return 155 - 70 * u - 50 * Math.exp(-(((u - .62) / .16) ** 2)) - 62 + 4; };
    const pane = (bar, edge) => `M${bar} ${low}V${sy}${levels.map(y => `L${edge(y).toFixed(1)} ${y.toFixed(1)}`).join('')}Z`;
    const under = low + 22, floor = sy + sh, lower = Array.from({ length: 13 }, (_, i) => floor + (under - floor) * i / 12);
    const paneLow = (bar, edge) => `M${bar} ${under}V${floor}${lower.map(y => `L${edge(y).toFixed(1)} ${y.toFixed(1)}`).join('')}Z`;
    const glassLow = `<clipPath id="glasslow"><path d="${paneLow(mid - 11, y => sx + Math.max(-8, curtain(y)))}${paneLow(mid + 11, y => sx + sw - Math.max(-8, curtain(y)))}"/></clipPath>`;
    const behind = (art, only) => only ? `<g clip-path="url(#glasslow)">${art}</g>` : `<g clip-path="url(#glass)">${art}</g><g clip-path="url(#glasslow)">${art}</g>`;
    const glass = `<clipPath id="glass"><path d="${pane(mid - 11, y => sx + curtain(y))}${pane(mid + 11, y => sx + sw - curtain(y))}"/></clipPath>`;
    const cloud = c => `<g transform="translate(${cx} ${cy}) scale(${k})"><g class="cloud">${part('bits', c)}</g></g>`;
    const stars = `<g class="stars">${[[.58, .36, 13], [.41, .16, 15], [.6, .07, 12], [.25, .06, 11]].map(([x, y, r], i) => twinkle(Math.round(sx + x * sw), Math.round(sy + y * sh), r, i)).join('')}</g>`;
    const defs = `<defs><radialGradient id="bulb"><stop stop-color="#fff0b0" stop-opacity=".85"/><stop offset=".4" stop-color="#ffe49a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe49a" stop-opacity="0"/></radialGradient></defs>`;
    return `${lay('day')}${lay('night')}${lay('party')}<svg class="sky" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${glass}<g clip-path="url(#glass)"><g class="lay day">${cloud('cloud')}</g><g class="lay night party">${stars}${cloud('cloudn')}</g></g>${glassLow}${decor(tall, behind)}</svg><svg class="garland" viewBox="0 0 ${w} 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${defs}${garland(w, 26, 58, tall ? 9 : 17)}</svg>`;
  }

  // The first screen waits for these, so that nothing pops in half drawn.
  const load = src => new Promise(done => { const im = new Image(); im.onload = im.onerror = done; im.src = src; });
  const choice = Local.get('light', 'auto'), hour = new Date().getHours(), first = choice === 'day' || (choice !== 'night' && hour >= 7 && hour < 19) ? 'day' : 'night'; // the light the game opens in
  const ready = Promise.all(['faces', 'cat0', 'cat8', 'tiles-' + first, 'tray4' + first[0], 'logo', 'balls', 'bits', `room-${first}-${innerHeight > innerWidth ? 'tall' : 'wide'}`].map(n => load(n + '.webp')));
  // The rest follows while people read the first screen.
  ready.then(() => { for (const n of ['cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'cat6', 'cat7', 'cat9', 'cat10', 'cat11', 'cat12', 'cat13', 'cat14', 'cat15', 'cat16', 'cat17', 'wear', 'season', 'crowns', 'tiles-day', 'tray4d', 'tiles-night', 'tray4n', 'tray5n']) load(n + '.webp'); });
  const wearIcon = id => { const [x, y, w, h] = Sprites.wear[2][id]; return `<svg class="wearicon" viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">${part('wear', id)}</svg>`; };
  return { wearIcon, season, cats, order, at, cat, head, ball, room, hat, hatSize, crownIcon, crownNames, crownLevel, wools, tile, glyph, tray, yarn, logo, ready };
})();
