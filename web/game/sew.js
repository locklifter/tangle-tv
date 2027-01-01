// Writing embroidered on the spools. The real text stays in the page, see-through, and gives the size; a
// drawing of the same text in thread lies over it: slanted strands that end unevenly, rounded by light, sunk into the knitting.
const Sew = (() => {
  const made = new Map(), pen = document.createElement('canvas'), rgb = c => { const x = pen.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#888'; x.fillStyle = c; const v = x.fillStyle; return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)); };
  const noise = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // On a light spool the thread is dark, on a dark one it is cream. On the paper label it is a deep shade of the spool's colour.
  function threadOn(c, label) { if (label) return rgb(c).map((v, i) => v * .3 + [38, 16, 54][i] * .7); const [r, g, b] = rgb(c), l = .3 * r + .59 * g + .11 * b; return l > 128 ? [r, g, b].map((v, i) => v * .2 + [38, 16, 54][i] * .8) : [255, 246, 226]; }
  // One letter. Letters are kept, so a number that changes is only put together again.
  function letter(text, font, px, k, thread) {
    const key = [text, px.toFixed(1), thread.map(Math.round)].join('|'); if (made.has(key)) return made.get(key);
    const pad = Math.ceil(px * .16), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    x.font = `400 ${px}px ${font}`; const wide1 = x.measureText(text).width, w = c.width = Math.ceil(wide1) + pad * 2, h = c.height = Math.ceil(px * 1.12) + pad * 2;
    const ink = blur => { x.clearRect(0, 0, w, h); x.filter = blur ? `blur(${blur}px)` : 'none'; x.font = `400 ${px}px ${font}`; x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; x.fillText(text, pad, pad + px * .92); return x.getImageData(0, 0, w, h).data; };
    const mask = ink(0), soft = ink(px * .045), wide = ink(px * .07), out = new ImageData(w, h), o = out.data;
    const a = -.42, cx = Math.cos(a), cy = Math.sin(a), gap = Math.max(1.7 * k, px * .062), at = (m, X, Y) => { X = Math.round(X); Y = Math.round(Y); return X < 0 || Y < 0 || X >= w || Y >= h ? 0 : m[(Y * w + X) * 4 + 3] / 255; };
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
      const i = (Y * w + X) * 4, across = (-cy * X + cx * Y) / gap, n = Math.floor(across), f = across - n, r = noise(n + text.charCodeAt(0) * 7), jag = (r - .5) * px * .07; // each strand reaches a little further, or less far
      const on = at(mask, X + cx * jag, Y + cy * jag), under = at(wide, X - px * .02, Y - px * .045);
      const round = Math.sin(Math.PI * f), lift = at(soft, X + 1, Y + 1) - at(soft, X - 1, Y - 1), high = Math.max(-.5, Math.min(.5, lift * px * .03)); // light from above left
      const shine = .66 + .34 * round ** .7 + high * .55 + (r - .5) * .13 + (at(soft, X, Y) - .75) * .16;
      const shade = under * .5 * (1 - on);
      for (let j = 0; j < 3; j++) o[i + j] = on ? Math.min(255, thread[j] * shine + (thread[0] < 128 ? 38 * round * Math.max(0, .5 + high) : 0)) : 25;
      o[i + 3] = 255 * Math.max(on, shade);
    }
    x.filter = 'none'; x.putImageData(out, 0, 0); if (made.size > 600) made.clear(); const it = { c, pad, step: wide1 + px * .03 }; made.set(key, it); return it;
  }
  // Puts the thread over the text of an element.
  function on(el, color, label) {
    el.querySelector('canvas')?.remove(); const text = el.textContent; if (!text) return;
    const s = getComputedStyle(el), k = Math.min(2, Math.max(1, devicePixelRatio || 1)), px = parseFloat(s.fontSize) * k, all = [...text].map(l => letter(l, s.fontFamily, px, k, threadOn(color, label))), c = document.createElement('canvas'), pad = all[0].pad;
    c.width = Math.ceil(all.reduce((n, l) => n + l.step, 0)) + pad * 2; c.height = all[0].c.height; const x = c.getContext('2d'); let at = 0; for (const l of all) { x.drawImage(l.c, Math.round(at), 0); at += l.step; }
    c.style.cssText = `width:${c.width / k}px;height:${c.height / k}px`; c.setAttribute('aria-hidden', 'true'); el.append(c);
  }
  // Sews the letters a count needs ahead of time, a few at a time, so that none has to wait for them later.
  function ready(el, color, letters, label) {
    const s = getComputedStyle(el), k = Math.min(2, Math.max(1, devicePixelRatio || 1)), px = parseFloat(s.fontSize) * k, font = s.fontFamily, thread = threadOn(color, label);
    return [...letters].map(l => () => letter(l, font, px, k, thread));
  }
  return { on, ready, letter, threadOn };
})();
