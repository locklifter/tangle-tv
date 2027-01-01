// Everything you see: knitted cats, crowns, felt letters, yarn and the room.
// The pictures are knitted stitch by stitch by the drawing scripts and packed in .webp sheets; sprites.js says where each part sits.
// Cats stay in separate parts (tail, body, head, eyes, mouth, crown) so that they can move.
const Art = (() => {
  // The scarf colour is the player's colour. Eyes and mouth are sewn in dark or light thread, whichever shows on the coat.
  const cats = [
    { name: 'Marmalade', scarf: '#63c5b5', eyes: 'd', mouth: 'd' },
    { name: 'Inky', scarf: '#ff93a8', eyes: 'l', mouth: 'l' },
    { name: 'Cloud', scarf: '#b79af0', eyes: 'd', mouth: 'd' },
    { name: 'Smoke', scarf: '#ff9d7e', eyes: 'd', mouth: 'd', rest: true },
    { name: 'Patches', scarf: '#7fb0f0', eyes: 'd', mouth: 'd', rest: true },
    { name: 'Mocha', scarf: '#f58fbd', eyes: 'd', mouth: 'l', rest: true },
    { name: 'Domino', scarf: '#ffcf5c', eyes: 'l', mouth: 'd', rest: true },
    { name: 'Biscuit', scarf: '#8fcb86', eyes: 'd', mouth: 'd', rest: true },
    // The dogs. Their pictures have the same parts as the cats', plus a nose and a tongue.
    { name: 'Honey', scarf: '#e8606b', eyes: 'd', mouth: 'd', dog: true, rest: true },
    { name: 'Pretzel', scarf: '#4aa8e0', eyes: 'l', mouth: 'd', dog: true, rest: true },
    { name: 'Freckles', scarf: '#f08a3c', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Frost', scarf: '#5b7be0', eyes: 'd', mouth: 'd', dog: true, rest: true },
    { name: 'Toast', scarf: '#3fae7c', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Bubbles', scarf: '#a65cc4', eyes: 'd', mouth: 'd', dog: true },
    { name: 'Maple', scarf: '#b9c840', eyes: 'd', mouth: 'd', dog: true, rest: true },
    { name: 'Truffle', scarf: '#e0559f', eyes: 'd', mouth: 'l', dog: true, rest: true },
    { name: 'Mozart', scarf: '#2fa39a', eyes: 'd', mouth: 'd' },                 // a sphynx, the family's cat
    { name: 'Slinky', scarf: '#7ea3c4', eyes: 'd', mouth: 'd', dog: true },   // a dachshund, the family's dog
    // The companions of the shop. nose: they have a nose of their own, as the dogs do.
    { name: 'Fox', scarf: '#2fa7a0', eyes: 'd', mouth: 'd', nose: true, shop: true },
    { name: 'Rabbit', scarf: '#5fa3f2', eyes: 'd', mouth: 'd', nose: true, shop: true },
    { name: 'Panda', scarf: '#ef6a6a', eyes: 'l', mouth: 'd', nose: true, shop: true },
    { name: 'Dragon', scarf: '#7d58d6', eyes: 'd', mouth: 'd', nose: true, shop: true },
  ];
  // The order they are shown in: first the cats, then the dogs. Their numbers never change, because results remember them:
  // those who rest can no longer be chosen, but old results still draw them.
  const extra = [...cats.keys()].filter(i => cats[i].shop);
  const order = [...cats.keys()].filter(i => !cats[i].shop && !cats[i].rest).sort((a, b) => !!cats[a].dog - !!cats[b].dog || a - b);
  const index = i => ((i | 0) % cats.length + cats.length) % cats.length, at = i => cats[index(i)];
  const awake = i => !at(i).rest ? index(i) : at(i).dog ? 12 : 0; // whoever had one that rests gets the corgi or the orange cat
  // The next free companion: a cat for a cat and a dog for a dog, then the others once those are all taken.
  const free = (want, taken) => { const c = awake(want), k = order.indexOf(c), line = [c, ...order.slice(k + 1), ...order.slice(0, Math.max(0, k))], kin = i => !at(i).dog === !at(c).dog; return [...line.filter(kin), ...line.filter(i => !kin(i))].find(i => !taken.includes(i)) ?? c; };
  const wools = ['#ffab91', '#ffd985', '#8fd3b6', '#ffa5bd', '#9fd0f3', '#c3b5f2'];

  // One part of a sheet, placed where it was drawn, or moved by dx, dy.
  function part(sheet, name, dx = 0, dy = 0) {
    const [W, H, all] = Sprites[sheet], [x, y, w, h, sx, sy, sw, sh] = all[name];
    return `<svg x="${+(x + dx).toFixed(3)}" y="${+(y + dy).toFixed(3)}" width="${w}" height="${h}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none"><image href="${sheet}.webp" width="${W}" height="${H}"/></svg>`;
  }
  const f = name => part('faces', name);
  // What the shop sells is in sheets of its own: wear2, paws2.
  const sheetOf = (sheet, name) => Sprites[sheet][2][name] ? sheet : Sprites[sheet + '2'][2][name] ? sheet + '2' : '', piece = (sheet, name) => { const s = sheetOf(sheet, name); return s && part(s, name); };

  /* ---------- Cats ---------- */
  // Every mood's eyes and mouth are in the drawing; CSS shows the ones named by data-mood.
  function face(i) {
    const { eyes: e, mouth: m, dog, nose } = at(i), lick = Sprites['cat' + index(i)][2].tongue ? part('cat' + index(i), 'tongue') : '', eyes = `<g class="lids">${part('cat' + index(i), 'eyes')}</g>`, tear = f('tear');
    const moods = {
      idle: eyes + f('calm' + m), happy: f('up' + e) + f('smile' + m) + lick, love: f('hearts') + f('smile' + m) + lick,
      laugh: f('up' + e) + f('laugh' + m) + tear + `<g transform="translate(120) scale(-1 1)">${tear}</g>`,
      shock: f('wide') + f('oh'), angry: eyes + f('cross' + e) + f('frown' + m), sad: eyes + f('worry' + e) + f('frown' + m) + tear,
      sleep: f('down' + e) + f('calm' + m), yawn: f('down' + e) + f('oh'), nervous: f('wide') + f('frown' + m),
    };
    return Object.entries(moods).map(([k, v]) => `<g class="m m-${k}">${v}</g>`).join('') + (dog || nose ? part('cat' + index(i), 'nose') : f('nose'));
  }
  // look: what the companion wears, as [hat, glasses, neck], each a number or 0 (see wear.js).
  // How big a thing is worn and how far it is moved, [scale, dx, dy], for the things drawn at another size and for the heads of another shape.
  const sits = { h15: [.94, 0, 0], n11: [.74, 0, 32], n12: [1.16, 0, -5], n12s: [1, 0, 0] }, sitsOn = { 16: { h15: [.94, 0, -5] }, 18: { h15: [.94, 0, -3] }, 19: { h15: [.94, 0, -25] }, 21: { h15: [.94, 0, -8] } }; // the halo goes clear of tall ears and horns
  const wornAs = (name, i, slot, x, y) => { const s = sheetOf('wear', name); if (!s) return ''; const [k, dx, dy] = sitsOn[index(i)]?.[name] || sitsOn[index(i)]?.[name[0]] || sits[name] || [slot ? 1 : .94, 0, 0]; return `<g class="worn w${'hgn'[slot]}" transform="translate(${x + dx} ${y + dy}) scale(${k})">${part(s, name)}</g>`; };
  const worn = (look, slot, x, y, i, side = '') => look?.[slot] ? wornAs('hgn'[slot] + look[slot] + side, i, slot, x, y) : '';
  const FLOATS = 15; // the halo: nothing on the head has to make room for it
  const headArt = (i, tuft, look = null, hats = true) => { const top = hats ? worn(look, 0, 60, 26, i) : ''; return `<g class="head">${part('cat' + index(i), 'head')}${tuft && (!top || look[0] === FLOATS) ? part('cat' + index(i), 'tuft') : ''}${face(i)}${worn(look, 1, 60, 66, i)}${top}</g>`; };
  // Two paws, tucked away until a pose in places.css (data-paws) brings them out: to clap, scratch, think or hide the eyes.
  const paws = i => `<g class="paws">${['l', 'r'].map(s => `<g class="paw ${s}">${piece('paws', 'p' + index(i))}</g>`).join('')}</g>`;
  function cat(i, mood = 'idle', wins = 0, look = null) {
    const s = 'cat' + index(i), n = look?.[2], behind = n === 8 || n === 9 || n === 12; // the cape, the wings and the backpack are on the back; the backpack has its straps in front
    return `<svg class="cat" data-mood="${mood}" viewBox="0 0 120 140" overflow="visible" aria-hidden="true"><ellipse class="ground" cx="62" cy="136" rx="50" ry="6"/>
      <g class="bob">${behind ? worn(look, 2, 60, 98, i) : ''}<g class="tail">${part(s, 'tail')}</g>${part(s, 'body')}${n === 12 ? worn(look, 2, 60, 98, i, 's') : behind ? '' : worn(look, 2, 60, 98, i)}${headArt(i, !wins, look, !wins)}${wins ? hat(wins, i) : ''}${paws(i)}</g></svg>`;
  }
  // The space a companion takes: the head alone, and the whole of it with its ears, horns and tail.
  const headBox = { 18: '-6 -10 132 111', 19: '-14 -45 148 146', 20: '-2 3 124 98', 21: '-22 -11 164 112' }, boxes = { 18: '-8 -10 156 152', 19: '-14 -45 148 187', 20: '-6 5 132 137', 21: '-22 -11 178 153' };
  const box = i => boxes[index(i)] || '-8 -6 136 148';
  const head = (i, mood, look = null) => `<svg class="cat headonly" data-mood="${mood}" viewBox="${headBox[index(i)] || '1 5 118 95'}" aria-hidden="true">${headArt(i, true, look, false)}</svg>`;

  /* ---------- Crowns ---------- */
  // Drawn from the middle of the lower edge. The crown gets richer with each win in a row.
  const crownNames = ['', 'Wool crown', 'Silver crown', 'Golden crown', 'Jewelled crown', 'Royal crown', 'Starry crown', 'Ice crown', 'Fire crown', 'Dragon crown', 'Legendary crown'];
  const crownLevel = wins => Math.max(0, Math.min(10, wins || 0));
  const twinkle = (x, y, r, i) => `<path class="twinkle" style="--i:${i}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff"/>`;
  const glints = { 3: [[-13, -32, 6]], 4: [[13, -36, 7], [-29, -26, 6]], 5: [[0, -48, 9], [-22, -24, 6]], 6: [[2, -50, 10], [-29, -36, 6], [25, -20, 6]], 7: [[1, -60, 9], [-25, -36, 6], [24, -30, 7]], 8: [[0, -14, 7], [-15, -46, 6], [21, -44, 6]], 9: [[-39, -64, 9], [39, -64, 9], [3, -22, 6]], 10: [[-30, -38, 8], [2, -52, 11], [28, -30, 7]] };
  function crown(wins) {
    const n = crownLevel(wins); if (!n) return '';
    return `<g class="crownart c${n}">${n === 10 ? `<g class="halo">${part('crowns', 'halo')}</g>` : ''}${part('crowns', 'c' + n)}${(glints[n] || []).map((g, i) => twinkle(...g, i)).join('')}</g>`;
  }
  const hatSize = wins => [.84, .86, .89, .91, .93, .96, .98, .96, .92, .87, 1.04][crownLevel(wins)]; // the tallest ones are held back, to stay clear of the ribbon above the podium
  const hat = (wins, i = 0) => `<g class="hat" transform="translate(60 27) scale(${hatSize(wins).toFixed(3)})">${crown(wins)}</g>`; // the crown where it sits on a cat
  // Cut close to each crown, since they differ in height, so it sits in the middle of a line. The one that flies keeps the crown's own origin.
  const sceptre = head => `<svg class="sceptre" viewBox="${head ? '10 4 90 96' : '0 0 110 244'}" aria-hidden="true"><image href="sceptre.webp" width="110" height="244"/></svg>`;
  const crownIcon = (wins, flying) => wins < 1 ? '' : `<svg class="crownicon" viewBox="${flying ? '-62 -76 124 88' : Sprites.crowns[2]['c' + crownLevel(wins)].slice(0, 4).join(' ')}" aria-hidden="true">${crown(wins)}</svg>`;

  /* ---------- Letters, board and yarn ---------- */
  // One letter is one unit wide. The day room has teal letters and coral yarn, the evening room purple letters and pink yarn.
  const day = () => document.body.dataset.scene === 'day', sheet = () => skin ? 'skin-' + SKINS[skin - 1] : day() ? 'tiles-day' : 'tiles-night';
  // A board from the shop (art/skins.py) has its own squares, letters and tray, the same by day and by night. It is used only once all its
  // pictures are here: without a connection the plain board stays, never a board without letters.
  const SKINS = ['quilt', 'winter', 'berry', 'biscuit', 'night', 'cats']; let skin = 0, wanted = 0;
  const got = src => new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = src; });
  async function reskin(n) {
    n = n > 0 && n <= SKINS.length ? n | 0 : 0; if (n === wanted) return; wanted = n; if (!n) { skin = 0; return; }
    const s = SKINS[n - 1]; try { await Promise.all([`skin-${s}`, `tray4-${s}`, `tray5-${s}`].map(f => got(f + '.webp'))); if (wanted === n) skin = n; } catch { if (wanted === n) skin = wanted = 0; }
  }
  const skinned = () => skin ? 'sk-' + SKINS[skin - 1] : '';
  const gridIcon = n => `<img class="gridicon" src="${n ? 'grid-' + SKINS[n - 1] : day() ? 'plain-day' : 'plain-night'}.webp" width="330" height="330" alt="">`;
  const ball = () => part('balls', day() ? 'b0' : 'b3'); // a wound ball of yarn, 100 by 100
  const tray = size => `<image class="tray" href="tray${size}${skin ? '-' + SKINS[skin - 1] : day() ? 'd' : 'n'}.webp" x="-.26" y="-.26" width="${size + .52}" height="${size + .52}"/>`;
  const tile = (i, x, y) => `<g class="plain">${part(sheet(), 'abc'[i % 3], x, y)}</g><g class="lit">${part(sheet(), 'on', x, y)}</g>`;
  const glyph = (l, x, y) => part(sheet(), l, x, y);
  // A knitted cord. Its colour tells how long the word is, up to seven letters and more, when it has every colour.
  const cordOf = n => n < 4 ? 'a' : n > 6 ? 'f' : 'cde'[n - 4];
  // A thread from the shop has its own look for every length: 1 a string of lights, 2 a starry one. 0: the colours above.
  let thread = 0; const THREADS = 2;
  function dye(n) { thread = n > 0 && n <= THREADS ? n | 0 : 0; if (thread) load('yarn2.webp'); }
  function yarn(points, tip, kind = thread) {
    const c = kind ? 'gh'[kind - 1] : cordOf(points.length), wool = kind ? 'yarn2' : 'yarn', out = [];
    points.slice(1).forEach(([x, y], k) => { const [a, b] = points[k]; out.push(`<g transform="translate(${a} ${b}) rotate(${Math.round(Math.atan2(y - b, x - a) * 180 / Math.PI)})">${part(wool, c + (x !== a && y !== b ? 2 : 1))}</g>`); });
    if (tip && points.length) {
      // The loose end is cut from the short cord to the length needed, with a pom-pom at the end.
      const [a, b] = points.at(-1), dx = tip[0] - a, dy = tip[1] - b, len = Math.min(1, Math.hypot(dx, dy)), [W, H, all] = Sprites[wool], [x, y, w, h, sx, sy, sw, sh] = all[c + 1], k = (len - x) / w;
      out.push(`<g transform="translate(${a} ${b}) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)})"><svg x="${x}" y="${y}" width="${w * k}" height="${h}" viewBox="${sx} ${sy} ${sw * k} ${sh}" preserveAspectRatio="none"><image href="${wool}.webp" width="${W}" height="${H}"/></svg></g>${part(wool, c + 't', tip[0], tip[1])}`);
    }
    return out.join('');
  }
  const threadIcon = n => { const word = [...(/^fr/.test(document.documentElement.lang) ? 'FIL' : 'SEW')], at = word.map((l, i) => [i + .5, .5]); return `<svg class="threadicon" viewBox="-.04 -.04 3.08 1.08" aria-hidden="true">${at.map(([x, y], i) => tile(i, x, y)).join('')}${yarn(at, null, n | 0)}${word.map((l, i) => glyph(l, i + .5, .5)).join('')}</svg>`; };
  // A little spool with both its rims (shop.css): 0 plain, 1 striped, 2 dotted, 3 rainbow, 4 gold. The colour is for the first three.
  const spoolIcon = (n, color = '#63c5b5') => `<span class="spoolicon sp${n | 0}" style="--c:${color}" aria-hidden="true"><i></i></span>`;
  const button = () => '<img class="woolbutton" src="button.webp" width="192" height="192" alt="">';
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
    const glow = [[0, -161, 62, '#ffd76a'], [0, -120, 26, '#8fc4ff'], [-15, -94, 24, '#fff'], [14, -92, 26, '#ff8fc0'], [-26, -61, 26, '#8fc4ff'], [3, -55, 28, '#ff9a6a'], [28, -62, 26, '#ffd76a'], [-38, -25, 26, '#ff8f7a'], [-12, -20, 26, '#ffd76a'], [16, -23, 24, '#fff'], [42, -28, 26, '#ff8fc0']], hues = [...new Set(glow.map(g => g[3]))];
    const lit = `<defs>${hues.map((c, i) => `<radialGradient id="fl${i}"><stop stop-color="${c}" stop-opacity=".8"/><stop offset=".25" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><g class="firlights" transform="translate(${fx} ${fy}) scale(${fk})">${glow.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#fl${hues.indexOf(c)})"/>`).join('')}</g>`;
    const near = { holidays: put('fir', fx, fy, fk) + lit, winter: put('snowman', fx, fy, fk), spring: put('tulips', fx + 10, fy, fk * 1.05), summer: put('bucket', fx - 85, fy - 6, fk * .85) + put('beachball', fx + 45, fy + 8, fk * .95), autumn: put('gourd', fx - 95, fy - 8, fk * .8) + put('pumpkin', fx + 25, fy + 8, fk * 1.15) }[now];
    const onSill = { spring: put('tulips', mid - 95, sill, .8), summer: put('starfish', mid - 95, sill, 1.1), autumn: put('gourd', mid - 95, sill, .7) }[now] || '';
    return `${snowy ? glass(white) : ''}${glass(`<g class="air">${air}</g>`)}${snowy ? glass(put('snow', mid, y1 + 2, 2.1), true) : ''}${onSill}${near}`;
  }
  // What moves in a place: every piece is a picture of its own that only slides, turns or fades, so a TV box can keep up.
  const nights = l => l === 'day' ? 'day' : 'night party';
  const liveFiles = (place, tall, light) => Object.keys(Sprites.live[place][tall ? 'tall' : 'wide'][light]).map(n => `place-${place}-${n}-${light}-${tall ? 'tall' : 'wide'}.webp`);
  function alive(place, tall) {
    const shape = tall ? 'tall' : 'wide', many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), at = (x, y, w, h) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
    const light = l => {
      const all = Sprites.live[place][shape][l], pic = (n, cls = n, extra = '') => `<img class="${cls}" alt="" src="place-${place}-${n}-${l}-${shape}.webp" style="${at(...all[n])}${extra}">`, night = l === 'night';
      const shooting = night || place === 'space' ? `<i class="shoot" style="${at(tall ? 70 : 62, 6, tall ? 26 : 12, .4)}"></i><i class="shoot b" style="${at(tall ? 50 : 34, 12, tall ? 26 : 12, .4)}"></i>` : '';
      const sparks = (n, top, high) => many(n, i => `<i class="spark" style="--i:${i};left:${(i * 37 + 9) % 97}%;top:${top + (i * 53 % 100) / 100 * high}%"></i>`);
      const wave = n => { const [x, y, w, h] = all[n]; return `<img class="${n} wave" alt="" src="place-${place}-${n}-${l}-${shape}.webp" style="${at(x - 2, y, w + 4, h)}">`; };
      return {
        beach: () => pic('cloud', 'cloudy') + pic('cloud2', 'cloudy slow') + shooting + wave('wave0') + `<div class="sail">${pic('boat')}</div>` + wave('wave1') + wave('wave2') + wave('wave3') + pic('front'),
        forest: () => pic('cloud', 'cloudy') + shooting + (night ? sparks(12, 52, 36) : many(3, i => `<svg class="moth" style="--i:${i};left:${[18, 47, 74][i]}%;top:${[58, 50, 62][i]}%;width:${tall ? 17 : 8}%" viewBox="-60 -60 120 120">${part('season', 'butterfly')}</svg>`)),
        space: () => shooting + sparks(9, 4, 50) + pic('saturn') + pic('earth') + pic('moon') + `<div class="ship">${pic('flame')}${pic('rocket')}</div>`,
        chalet: () => { const [x0, y0, x1, y1] = tall ? [40, 16, 90, 39.47] : [64.06, 12.04, 92.71, 54.63], [fx, fy, fw, fh] = all.fire1; return `<div class="pane" style="${at(x0, y0, x1 - x0, y1 - y0)}">${many(14, i => `<i class="flake" style="--i:${i};left:${(i * 29 + 4) % 97}%"></i>`)}</div>` + `<i class="blaze" style="${at(fx - fw * 1.8, fy - fh * .5, fw * 4.6, fh * 2)}"></i>` + pic('fire0') + pic('fire1') + pic('fire2'); },
      }[place]();
    };
    return `<div class="alive ${shape} in-${place}">${['day', 'night'].map(l => `<div class="lay ${nights(l)}">${light(l)}</div>`).join('')}</div>`;
  }
  function room(tall, place = '') {
    const [w, h] = tall ? [1000, 1875] : [1920, 1080], shape = tall ? 'tall' : 'wide', [cx, cy, k] = tall ? [592, 440, .62] : [306, 232, .84], [sx, sy, sw, sh] = tall ? [420, 330, 470, 520] : [130, 120, 520, 530];
    // Each light is its own layer, so that changing the scene is only a fade between finished pictures.
    if (place) { const h = tall ? 1875 : 1080, w = tall ? 1000 : 1920; return `${['day', 'night', 'party'].map(n => `<div class="lay ${n}" style="background-image:url(place-${place}-${n === 'day' ? 'day' : 'night'}-${tall ? 'tall' : 'wide'}.webp)"></div>`).join('')}${alive(place, tall)}<svg class="garland" viewBox="0 0 ${w} 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><radialGradient id="bulb"><stop stop-color="#fff0b0" stop-opacity=".85"/><stop offset=".4" stop-color="#ffe49a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe49a" stop-opacity="0"/></radialGradient></defs>${garland(w, 26, 58, tall ? 9 : 17)}</svg>`; }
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
  const ready = Promise.all(['yarn', 'paws', 'faces', 'cat' + awake(Local.get('me', {}).cat ?? order[0]), 'tiles-' + first, 'tray4' + first[0], 'logo', 'balls', 'bits', `room-${first}-${innerHeight > innerWidth ? 'tall' : 'wide'}`].map(n => load(n + '.webp')));
  // The rest follows while people read the first screen.
  ready.then(() => { for (const n of [...order.map(i => 'cat' + i), 'wear', 'season', 'crowns', 'sceptre', 'fight', 'rx', 'tiles-day', 'tray4d', 'tiles-night', 'tray4n', 'tray5n', 'curtain-day', 'curtain-night']) load(n + '.webp'); })
    // Last, one after the other, what only the shop sells.
    .then(async () => { for (const n of ['button', 'wear2', 'paws2', 'cat18', 'cat19', 'cat20', 'cat21', 'spool-stripe', 'spool-dots', 'spool-rainbow', 'spool-gold', 'rim-gold', 'yarn2']) await load(n + '.webp'); });
  // Small drawings for the modes, the tabs and the options, in the colours of the game.
  const ICONS = {
    day: n => `<rect x="6" y="10" width="52" height="48" rx="11" fill="#fffaf0" stroke="#d9c3a4" stroke-width="2.500"/><path d="M6 25V21a11 11 0 0 1 11-11h30a11 11 0 0 1 11 11v4z" fill="#e2593f"/><path d="M20 5v10M44 5v10" stroke="#8c6b5a" stroke-width="5" stroke-linecap="round"/><path d="M12 53h40" stroke="#e9b9a8" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/><text x="32" y="48" text-anchor="middle" font-size="23" fill="#3b2c3f" style="font-family:var(--round)">${n}</text>`,
    path: () => `<path d="M10 53C34 56 20 36 34 35S50 28 46 17" fill="none" stroke="#b34d6e" stroke-width="10" stroke-linecap="round"/><path d="M10 53C34 56 20 36 34 35S50 28 46 17" fill="none" stroke="#ff9db4" stroke-width="6" stroke-dasharray="7 3" stroke-linecap="round"/><circle cx="11" cy="52" r="8" fill="#5fc3a0" stroke="#fff" stroke-width="2.500"/><circle cx="33" cy="36" r="7" fill="#7fb7ff" stroke="#fff" stroke-width="2.500"/><path d="M46 3l4 8.400 9.200 1.200-6.700 6.400 1.700 9.200L46 23.800l-8.200 4.400 1.700-9.200-6.700-6.400 9.200-1.200z" fill="#ffcb45" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>`,
    play: () => `<circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" stroke-width="6"/><path d="M14 24c14 0 26 8 32 22M22 13c14 2 26 12 32 25" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,
    hat: () => `<circle cx="32" cy="11" r="7" fill="currentColor"/><path d="M12 42c0-32 40-32 40 0" fill="none" stroke="currentColor" stroke-width="6"/><rect x="6" y="41" width="52" height="14" rx="7" fill="currentColor"/>`,
    house: () => `<path d="M8 31L32 10l24 21M14 28v25h36V28" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 47c-14-9-5-18 0-11 5-7 14 2 0 11z" fill="currentColor"/>`,
    tv: () => `<rect x="7" y="9" width="50" height="35" rx="9" fill="none" stroke="currentColor" stroke-width="6"/><path d="M22 55h20" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`,
    board: () => `<rect x="8" y="8" width="48" height="48" rx="11" fill="none" stroke="currentColor" stroke-width="6"/><path d="M24 9v46M40 9v46M9 24h46M9 40h46" stroke="currentColor" stroke-width="4"/>`,
    star: () => `<path d="M32 9l7 15 16 2-12 11 3 17-14-8-14 8 3-17L9 26l16-2z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>`,
    list: () => `<path d="M12 17H52M12 32H52M12 47H38" stroke="currentColor" stroke-width="7.500" stroke-linecap="round"/>`,
    bars: () => `<path d="M14 54V36M32 54V14M50 54V26" stroke="currentColor" stroke-width="11" stroke-linecap="round"/>`,
    tune: () => `<path d="M12 18h40M12 32h40M12 46h26" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    grid: () => `<path d="M13 13h13v13H13zM38 13h13v13H38zM13 38h13v13H13zM38 38h13v13H38z" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    left: () => `<path d="M39 14L21 32l18 18" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    right: () => `<path d="M25 14l18 18-18 18" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    sunny: () => `<path d="M32 22a10 10 0 1 0 0 20 10 10 0 0 0 0-20M32 6v5M32 53v5M6 32h5M53 32h5M14 14l3 3M47 47l3 3M14 50l3-3M47 17l3-3" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    moon: () => `<path d="M53 37A23 23 0 1 1 27 11a18 18 0 0 0 26 26z" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    clock: () => `<path d="M32 18v14l9 5M32 8a24 24 0 1 0 0 48 24 24 0 0 0 0-48" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    turn: () => `<path d="M53 30A21 21 0 1 0 46 47M54 13v17H37" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    flag: () => `<path d="M15 57V8M15 11h35l-9 11 9 11H15" fill="none" stroke="currentColor" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    lock: () => `<path d="M20 30v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#fff" stroke-width="6"/><rect x="13" y="29" width="38" height="27" rx="8" fill="#fff"/><circle cx="32" cy="42" r="4.500" fill="#4a3a5c"/>`,
    alone: () => [[14, 34, '#ff9d6e'], [32, 26, '#6fc3f0'], [50, 34, '#ffcb45']].map(([x, y, c]) => mug(x, y, 8.500, c)).join(''),
    duo: () => [[11, 27, '#ffb52e'], [23, 39, '#ffb52e'], [41, 39, '#7f8cff'], [53, 27, '#7f8cff']].map(([x, y, c]) => mug(x, y, 7.500, c)).join('') + `<path d="M32 14v38" stroke="currentColor" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/>`,
    all: () => `<circle cx="32" cy="35" r="19" fill="none" stroke="#ff9db4" stroke-width="5" stroke-dasharray="8 4"/>` + [[32, 14, '#ff9d6e'], [13, 42, '#6fc3f0'], [51, 42, '#ffcb45']].map(([x, y, c]) => mug(x, y, 8.500, c)).join(''),
  };
  // The same drawings cut out of felt: a thick lower edge, the body, and a seam.
  const DYE={coral:['#f0705a','#b8412f'],gold:['#ffcb4d','#c98a17'],teal:['#3fb48f','#1f7a5e'],blue:['#62b2ec','#2f74ad'],lilac:['#a58bee','#6b50bb'],cream:['#fbe6c4','#c39f6c'],pink:['#ff94b4','#c4527a']};
// one felt cut-out: thick lower edge, body, lit top edge
  const cut=(d,c,w=4)=>`<path d="${d}" transform="translate(0 4)" fill="${DYE[c][1]}" stroke="${DYE[c][1]}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="${DYE[c][0]}" stroke="${DYE[c][0]}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const sew=(d,o='#fff',w=2.6)=>`<path d="${d}" fill="none" stroke="${o}" stroke-width="${w}" stroke-dasharray="5 3.6" stroke-linecap="round" opacity=".9"/>`;
  const line=(d,c,w=11)=>`<path d="${d}" transform="translate(0 4)" fill="none" stroke="${DYE[c][1]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${DYE[c][0]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`+sew(d,'#fff',2.2);
  const circ=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
  const teeth=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);return`M${32+x*16} ${31+y*16}L${32+x*24} ${31+y*24}`}).join('');
  const FELT = {
play:cut(circ(32,30,24),'coral',3)+`<path d="M11 25c16-3 32 6 38 21M19 12c17 0 33 10 37 25M9 36c10-1 20 5 26 17" fill="none" stroke="#ffc0ae" stroke-width="4.500" stroke-linecap="round"/><path d="M13 22c4-7 9-11 15-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>`,
hat:cut('M11 40C10 6 54 6 53 40z','teal')+sew('M22 36C22 24 26 18 32 17M42 36C42 28 41 23 39 20')+cut('M9 41H55V51H9z','cream',7)+`<path d="M15 41v10M24 41v10M33 41v10M42 41v10M50 41v10" stroke="#cdb48f" stroke-width="2.600" stroke-linecap="round"/>`+cut(circ(32,9,7),'pink',2),
shop:cut('M13 27H51V54H13z','cream')+`<path d="M27 56V40a5 5 0 0 1 10 0V56z" fill="#b8412f"/>`+cut('M10 9H54L59 25a7 7 0 0 1-13.500 3a7 7 0 0 1-13.500 0a7 7 0 0 1-13.500 0a7 7 0 0 1-13.500-3z','gold',3)+`<path d="M22 9l-3.500 19M42 9l3.500 19M32 9v19" stroke="#fff4df" stroke-width="4.500" stroke-linecap="round"/>`,
house:cut('M14 28H50V54H14z','cream')+cut('M32 8L58 30H6z','blue',5)+sew('M17 26L32 13.500L47 26')+`<path d="M32 51c-14-8-6-17 0-10 6-7 14 2 0 10z" fill="#f0705a" stroke="#b8412f" stroke-width="1.500"/>`,
bars:cut('M7 37H20V54H7z','pink')+cut('M26 11H39V54H26z','lilac')+cut('M45 25H58V54H45z','gold')+sew('M13.500 41V52M32.500 16V52M51.500 30V52'),
gear:cut(teeth+circ(32,31,15),'lilac',9)+sew(circ(32,31,15))+`<circle cx="32" cy="31" r="6.500" fill="#fff4df" stroke="#6b50bb" stroke-width="3"/>`,
back:line('M40 12L20 31L40 50','coral',14),
turn:line('M51 34A20 20 0 1 1 44 17','teal',10)+cut('M41 6L55 23L36 26z','teal',5),
flag:line('M15 56V9','gold',7).replace(/<path[^>]*dasharray[^>]*>/,'')+cut('M17 10H53L43 22L53 34H17z','coral',4)+sew('M22 15H44L38 22L44 29H22'),
star:cut('M32 8l7.400 15 16.600 2.400-12 11.700 2.800 16.500L32 45.800 17.200 53.600 20 37.100 8 25.400 24.600 23z','gold',7)+sew('M32 15l5 10.500 11.500 1.700-8.300 8 2 11.500L32 41.300 21.800 46.700 23.800 35.200 15.500 27.200 27 25.500z','#a96a08',2.400),
list:line('M12 14H52','coral',9)+line('M12 31H52','gold',9)+line('M12 48H38','teal',9),
grid:cut('M10 9H26V25H10z','coral')+cut('M38 9H54V25H38z','gold')+cut('M10 37H26V53H10z','teal')+cut('M38 37H54V53H38z','blue'),
tv:cut('M8 12H56V44H8z','cream',7)+`<path d="M13 16H51V40H13z" fill="#62b2ec" stroke="#2f74ad" stroke-width="2.500" stroke-linejoin="round"/><path d="M18 21h9M18 27h5" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".8"/>`+cut('M23 53H41V55H23z','gold',5),
board:cut('M9 9H55V55H9z','blue',6)+[[14,14],[34,14],[14,34],[34,34]].map(([x,y])=>`<rect x="${x}" y="${y}" width="16" height="16" rx="5" fill="#fff4df" stroke="#c39f6c" stroke-width="1.500"/>`).join('')};
  const mug = (x, y, r, c) => `<path d="M${x - r} ${y}l1-${r * 1.4} ${r * .8} ${r * .6}h${r * .4}l${r * .8}-${r * .6} 1 ${r * 1.4}z" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .35}" cy="${y}" r="${r * .14}" fill="#3b2c3f"/><circle cx="${x + r * .35}" cy="${y}" r="${r * .14}" fill="#3b2c3f"/>`;
  const icon = (id, n) => `<svg class="modeicon${FELT[id] ? ' feltic' : ''}" viewBox="0 0 64 64" aria-hidden="true">${FELT[id] || ICONS[id](n)}</svg>`;
  // What is still to be won stays a surprise: a felt padlock, in the colour of how rare the thing is.
  const lock = tier => { const [c, d] = [['#b9a6e8', '#6d57ab'], ['#7fb6f5', '#33659f'], ['#ffcf4f', '#b57a12']][tier]; return `<svg class="wearicon lock" viewBox="0 0 60 60" aria-hidden="true"><g class="shackle"><path d="M18 28V19a12 12 0 0 1 24 0v9" fill="none" stroke="#2a1c4d44" stroke-width="8" transform="translate(0 2)"/><path d="M18 28V19a12 12 0 0 1 24 0v9" fill="none" stroke="#efe6d8" stroke-width="7"/><path d="M18 28V19a12 12 0 0 1 24 0v9" fill="none" stroke="#a99c8c" stroke-width="1.6" stroke-dasharray="3 3"/></g><rect x="9" y="28" width="42" height="30" rx="9" fill="${d}"/><rect x="9" y="25" width="42" height="30" rx="9" fill="${c}"/><rect x="12.500" y="28.500" width="35" height="23" rx="6" fill="none" stroke="#fffaf0" stroke-width="1.600" stroke-dasharray="3.500 3" stroke-linecap="round"/><path d="M30 46c-9-5.500-6-11.500-2.500-11 1.500.2 2.500 1.800 2.500 1.800s1-1.600 2.500-1.800c3.500-.5 6.500 5.500-2.500 11z" fill="#2a1c4d"/></svg>`; };
  const wearIcon = id => { const s = sheetOf('wear', id), [x, y, w, h] = Sprites[s][2][id]; return `<svg class="wearicon" viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">${part(s, id)}</svg>`; };
  const power = k => `<svg class="power" viewBox="-50 -50 100 100" aria-hidden="true">${part('fight', k)}</svg>`, onCell = (k, x, y, s) => `<g transform="translate(${x + .5} ${y + .48}) scale(${s})">${part('fight', k)}</g>`;
  return { power, onCell, liveFiles, load, wearIcon, lock, icon, season, cats, order, extra, box, dye, reskin, skinned, gridIcon, threadIcon, spoolIcon, button, at, awake, free, cat, head, ball, room, hat, hatSize, crownIcon, sceptre, crownNames, crownLevel, wools, tile, glyph, tray, yarn, cord: n => [thread ? 'yarn2' : 'yarn', thread ? 'gh'[thread - 1] : cordOf(n)], logo, ready };
})();
