// The picture above the main story when no country is in it: a board of small lights, like the ones in a stock exchange. A crypto story shows
// the real price of the last 24 hours, every other topic its own moving sign. It runs only while it is on the screen and can be paused.
const board = (() => {
const SIGN = { Fed: 'bank', 'Central banks': 'bank', Energy: 'pump', Tech: 'chip', Stocks: 'bell', Markets: 'bell', Bonds: 'percent', Earnings: 'report', 'US data': 'bars', Data: 'bars', 'Before the open': 'sun', Crypto: 'blocks' };
const say = s => window.TR ? TR.say(s) : s, sat = x => x < 0 ? 0 : x > 1 ? 1 : x, hyp = Math.hypot, mod = (a, n) => ((a % n) + n) % n, bump = (z, k = 1) => Math.exp(-z * z * k);
// distance to simple shapes, below zero is inside
const dCirc = (x, y, a, b, r) => hyp(x - a, y - b) - r;
const dBox = (x, y, a, b, w, h, r = 0) => { const p = Math.abs(x - a) - w + r, q = Math.abs(y - b) - h + r; return Math.min(Math.max(p, q), 0) + hyp(Math.max(p, 0), Math.max(q, 0)) - r; };
const dSeg = (x, y, ax, ay, bx, by, r) => { const p = x - ax, q = y - ay, e = bx - ax, f = by - ay, k = sat((p * e + q * f) / (e * e + f * f || 1)); return hyp(p - e * k, q - f * k) - r; };
const dPoly = (x, y, v) => { let d = 1e9, s = 1; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { d = Math.min(d, dSeg(x, y, v[i][0], v[i][1], v[j][0], v[j][1], 0)); if ((v[i][1] > y) !== (v[j][1] > y) && x < (v[j][0] - v[i][0]) * (y - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) s = -s; } return s * d; };
// one light: how bright it is (A) and how red (B). The signs are drawn in lights, not in pixels: x and y are whole numbers from the middle
let A = 0, B = 0;
const ink = (d, s = 1) => { const v = sat(.5 - d) * s; if (v > A) A = v; }, red = (d, s = 1) => { const v = sat(.5 - d) * s; if (v > B) B = v; }, cut = d => { A *= 1 - sat(.5 - d); }, line = d => Math.abs(d) - .5;
const BOLT = [[2.2, -12], [-7.7, .65], [-1.1, .65], [-2.2, 10], [7.7, -3.2], [1.1, -3.2]];
const ROOF = [[-14.4, -4.6], [14.4, -4.6], [0, -13]];
const SIGNS = {
  bell(t) { // rings, swings out, rests
    const k = mod(t, 5.2), e = Math.exp(-k * .8), a = .38 * Math.sin(k * 5.6) * e, c = Math.cos(a), s = Math.sin(a), b = .6 * Math.sin(k * 5.6 - .8) * e;
    return (x, y) => {
      const X = x * c + (y + 12) * s, Y = (y + 12) * c - x * s, w = Y < 7 ? 5.6 * Math.sqrt(Math.max(0, 1 - ((7 - Y) / 5.2) ** 2)) : 5.6 + 2.8 * ((Y - 7) / 8.5) ** 2.4;
      ink(Math.max(Math.abs(X) - w, 1.8 - Y, Y - 15.5)); ink(dBox(X, Y, 0, 17, 9.6, .9, .9)); ink(line(dCirc(X, Y, 0, .4, 1.2))); red(dCirc(x, y, -Math.sin(b) * 19, Math.cos(b) * 19 - 12, 1.8));
      const r = hyp(x, y + 1); if (Math.abs(y + 1) < Math.abs(x) * .6) for (let n = 0; n < 3; n++) { const R = 13 + k * 11 - n * 4.4; if (R > 13) ink(line(r - R), sat(1.3 - (R - 13) / 20) * .85 * sat(e * 2.4)); }
    };
  },
  bank(t) { // light walks through the columns
    const L = [0, 1, 2, 3, 4].map(i => .5 + .5 * bump(mod(t * 1.7 - i * .62, 5.4) - 1.2, 1.6)), q = 1.2 + .5 * Math.sin(t * 2.6);
    return (x, y) => {
      if (y < -3) { ink(dPoly(x, y, ROOF)); cut(dCirc(x, y, 0, -8, 2.4)); red(dCirc(x, y, 0, -8, q)); } if (y < 0) ink(dBox(x, y, 0, -2.5, 12.5, 1)); if (y > 6) { ink(dBox(x, y, 0, 8, 12.5, .5)); ink(dBox(x, y, 0, 10, 14.5, .5)); }
      const i = Math.round(x / 5); if (y > -2 && y < 8 && i > -3 && i < 3) ink(dBox(x, y, i * 5, 3, 1.5, 3.5), L[i + 2]);
    };
  },
  pump(t) { // the donkey nods, the oil runs away in the pipe
    const q = t * 1.8, a = .24 * Math.sin(q), c = Math.cos(a), s = Math.sin(a), px = 11 + 2.8 * Math.cos(q), py = 2.4 + 2.8 * Math.sin(q);
    return (x, y) => {
      if (y > 11) return; if (y === 10) ink(0, .5); if (x < -16 && y > 8) for (let i = 0; i < 9; i++) red(dCirc(x, y, -17 - mod(t * 6.6 + i * 6, 54), 10, .95));
      if (x < -19 || x > 18) return; if (y < 3) { const X = (x + 1) * c + (y + 7) * s, Y = (y + 7) * c - (x + 1) * s; ink(dBox(X, Y, 0, 0, 12.5, .9, .6)); red(dBox(X, Y, -13.6, 1.5, 1.7, 4, 1.2)); }
      if (x < -12) { ink(dSeg(x, y, -15, -2 - 13.6 * s, -15, 8, .45), .8); ink(dBox(x, y, -15, 8.5, 1.5, 1)); }
      else if (x > -8 && x < 6) { ink(dSeg(x, y, -1, -7, -5.6, 9, .6)); ink(dSeg(x, y, -1, -7, 3.6, 9, .6)); ink(dSeg(x, y, -3.2, 2, 1.2, 2, .5)); }
      if (x > 5) { ink(dSeg(x, y, -1 + 12 * c, -7 + 12 * s, px, py, .5)); ink(dSeg(x, y, px, py, 22 - px, 4.8 - py, .6)); ink(dCirc(x, y, 22 - px, 4.8 - py, 1.7)); ink(dBox(x, y, 11, 8, 4.5, 1.5, .4)); }
    };
  },
  chip(t) { // signals run in from both sides and light the core
    const beat = bump(mod(t * 1.05, 1) - .12, 26), run = []; for (let i = 0; i < 12; i++) { const k = mod(t * .4 + i * .619, 1.3), o = (i % 3 - 1) * 4, m = i % 2 ? 1 : -1; if (k < 1) run.push(k < .8 ? [m * (47 - 32 * k / .8), o * 2.25 - 1] : [m * (15 - 7 * (k - .8) / .2), (o * 2.25 - o * 1.25 * Math.min(1, (k - .8) / .14)) - 1]); }
    return (x, y) => {
      const X = Math.abs(x), Y = y + 1, V = Math.abs(Y); if (X < 9 && V < 9) { ink(line(dBox(x, Y, 0, 0, 7, 7, 1.6))); red(dBox(x, Y, 0, 0, 3.5, 3.5, .8), .6 + .4 * beat); }
      if (X > 6) for (let o = -4; o < 5; o += 4) { ink(dSeg(X, Y, 8, o, 9, o, .5)); ink(X < 15.5 ? dSeg(X, Y, 10, o, 15, o * 2.25, .45) : Math.abs(Y - o * 2.25) - .5, .46); }
      if (X < 6 && V > 6) { const o = Math.round(x / 4) * 4; ink(dSeg(x, V, o, 8, o, 9, .5)); ink(dSeg(x, V, o, 10, o, 40, .5), .3); }
      for (const [a, b] of run) if (Math.abs(x - a) < 2 && Math.abs(y - b) < 2) ink(dCirc(x, y, a, b, 1.1));
    };
  },
  percent(t) { // the two rings breathe in turn, a light runs along the stroke
    const p = .6 * Math.sin(t * 1.9), k = .5 - .5 * Math.cos(t * 1.25);
    return (x, y) => { ink(dSeg(x, y, 6, -12, -6, 9, .9), .72); ink(Math.abs(dCirc(x, y, -8, -7, 3.6 + p)) - .95); ink(Math.abs(dCirc(x, y, 8, 4, 3.6 - p)) - .95); red(dCirc(x, y, 6 - 12 * k, -12 + 21 * k, 1.6)); };
  },
  report(t) { // the page writes itself
    const k = mod(t, 7), L = [10, 11, 7, 11, 9, 5], at = k / .72, out = 1 - sat((k - 6.1) / .7), i = Math.min(5, Math.floor(at)), X = -5 + L[i] * sat(at - i);
    return (x, y) => { ink(line(dBox(x, y, 0, -1.5, 8, 10.5, 1.6))); ink(dBox(x, y, -3, -9.5, 2.5, 1)); for (let n = 0; n < 6; n++) if (at > n) ink(dSeg(x, y, -5, -6 + n * 2, -5 + L[n] * sat(at - n), -6 + n * 2, .5), .85 * out); red(dCirc(x, y, X, -6 + i * 2, 1.15), at < 6 ? 1 : out * (.6 + .4 * Math.cos((at - 6) * 5.2))); };
  },
  bars(t) { // never the same twice, up as often as down
    const H = Array.from({ length: 13 }, (_, i) => 10 + 3.8 * Math.sin(i * .85 + t * .95) + 2.8 * Math.sin(i * 1.9 - t * .7) + 1.4 * Math.sin(i * 3.1 + t * 1.7));
    return (x, y) => { ink(dSeg(x, y, -20, 10, 21, 10, .5), .55); const i = Math.round((x + 17.5) / 3); if (i >= 0 && i < 13) (i === 12 ? red : ink)(dBox(x, y, i * 3 - 17.5, 8.5 - H[i] / 2, 1, H[i] / 2), i === 12 ? 1 : .5 + .038 * i); };
  },
  sun(t) { // the hour before the open
    const up = 6 - 5.5 * (.5 - .5 * Math.cos(Math.min(t, 3) * Math.PI / 3)) - .4 * Math.sin(t * .8), N = Math.PI / 6;
    return (x, y) => {
      if (y < 7) { red(dCirc(x, y, 0, up, 6)); const r = hyp(x, y - up), a = Math.atan2(y - up, x) + t * .12, n = Math.round(a / N), z = Math.abs(a - n * N) * r; ink(Math.max(z - .75, 8.2 - r, r - 11 - .8 * Math.sin(t * 2 + n * 2)), .9); }
      ink(dSeg(x, y, -24, 7, 24, 7, .5)); for (let i = 1; i < 4; i++) ink(dSeg(x, y, -13 + i * 3 + .8 * Math.sin(t * 1.4 + i), 7 + i * 2, 13 - i * 3 + .8 * Math.sin(t * 1.4 + i), 7 + i * 2, .5), .72 - i * .12);
    };
  },
  blocks(t) { // the next block joins the chain
    const k = mod(t, 2.8), j = 1 - Math.pow(1 - sat(k / .9), 3), sh = sat((k - 1.5) / .9), m = 10 * sh * sh * (3 - 2 * sh), last = 20 - m + (1 - j) * 26;
    return (x, y) => { const i = Math.round((x - 10 + m) / 10); if (i < 2) { const c = i * 10 + 10 - m, d = dBox(x, y, c, -1, 3, 3, .8); ink(line(d), .9); ink(d + 2, .5); if (y === -1) for (const e of [c - 5, c + 5]) ink(dSeg(x, y, e - .4, -1, e + .4, -1, .5), .7); } red(line(dBox(x, y, last, -1, 3, 3, .8))); red(dBox(x, y, last, -1, 1, 1), .8); };
  },
  bolt(t) { // our own sign: a flash, then the news spreads
    const k = mod(t, 3.6), f = Math.exp(-k * 2.4);
    return (x, y) => { red(dPoly(x, y, BOLT) - .15 - .3 * f, .88 + .12 * f); const r = hyp(x, y + 1); for (const R of [k * 17 + 3, k * 17 - 5]) if (R > 11) ink(Math.abs(r - R) - .7, sat(1.2 - R / 38) * .75); };
  }
};
const MOTION = '<path class="ps" d="M9 6.5v11M15 6.5v11"/><path class="pl" d="M8.5 6l9 6-9 6z"/>';

return function board(cv, item, onTap) {
  let g = cv.getContext && cv.getContext('2d'); if (!g) return false;
  const box = cv.parentElement, sign = SIGNS[SIGN[item.topic]] || SIGNS.bolt, want = (item.coins || []).slice(0, 2), ac = new AbortController(), sig = { signal: ac.signal };
  let w = 0, h = 0, dpr = 1, p = 7, nx = 0, ny = 0, mid = 0, C = {}, dim = null, layer = null, T = 0, last = 0, raf = 0, near = false, D = null, D0 = null, from = -1, hover = null, taps = [], hold = store.get('in_still', false) === true;
  const rest = () => hold || calm.matches, css = () => { const c = getComputedStyle(document.documentElement), v = k => c.getPropertyValue(k).trim(); C = { ink: v('--ink'), soft: v('--ink2'), low: v('--ink3'), red: v('--logored'), dot: v('--dot'), card: v('--card'), up: v('--up'), down: v('--down') }; };
  function size() {
    layer = null; const b = cv.getBoundingClientRect(); w = b.width; h = b.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); p = Math.max(5.6, Math.min(7.2, w / 58)); nx = Math.floor(w / p / 2); ny = Math.floor((h - 4) / p); mid = Math.round(ny * .45);
    // the lights that are off never change: drawn once
    dim = document.createElement('canvas'); dim.width = cv.width; dim.height = cv.height; const d = dim.getContext('2d'); d.setTransform(dpr, 0, 0, dpr, 0, 0); d.fillStyle = C.dot; d.globalAlpha = .3; d.beginPath(); each((x, y) => { d.moveTo(x + .9, y); d.arc(x, y, .9, 0, 6.283); }); d.fill();
  }
  const each = f => { for (let j = 0; j <= ny; j++) for (let i = -nx; i <= nx; i++) f(w / 2 + i * p, 4 + j * p, i, j - mid); };
  // lights are collected by brightness, five steps for each colour, and drawn together
  let pot = {}; const put = (c, v, x, y) => { const k = c + Math.ceil(Math.min(1, v) * 5); (pot[k] || (pot[k] = [])).push(x, y); };
  function pour(cols) { for (const k in pot) { const l = Number(k.slice(-1)) / 5, r = .9 + l * (p * .37 - .9), a = pot[k]; g.fillStyle = cols[k.slice(0, -1)]; g.globalAlpha = .28 + .72 * l; g.beginPath(); for (let i = 0; i < a.length; i += 2) { g.moveTo(a[i] + r, a[i + 1]); g.arc(a[i], a[i + 1], r, 0, 6.283); } g.fill(); } g.globalAlpha = 1; pot = {}; }
  const ripple = (x, y) => { let v = 0; for (const q of taps) { const a = T - q.t; if (a < 1.3) v = Math.max(v, bump((hyp(x - q.x, y - q.y) - a * 210) / 15) * (1 - a / 1.3)); } return v; };

  function drawSign() {
    const quiet = rest(), f = sign(quiet ? 1.5 : T), front = T * 46;
    each((x, y, i, j) => {
      A = B = 0; f(i, j);
      if (!quiet) { const r = hyp(i, j), k = sat((front - r) / 6); A *= k; B *= k; if (T < 1.6) A = Math.max(A, .7 * bump((front - r) / 2.8) * (1 - T / 1.6)); A = Math.max(A, ripple(x, y)); }
      if (B > .07 && B >= A * .6) put('r', B, x, y); else if (A > .07) put('i', A * .9, x, y);
    });
    pour({ r: C.red, i: C.soft });
  }

  // ---- the price: a line for every coin of the headline, in percent of 24 hours ago
  const PAD = { t: 56, b: 54 }, fit = d => { const all = d.flatMap(s => s.y), lo = Math.min(...all), hi = Math.max(...all); return { lo, k: 1 / Math.max(hi - lo, .4) }; };
  const px = i => i / (D[0].y.length - 1) * (w - 30), py = v => h - PAD.b - (v - D.lo) * D.k * (h - PAD.t - PAD.b);
  const at = (s, x) => { const z = sat(x / (w - 30)) * (s.y.length - 1), i = Math.min(s.y.length - 2, Math.floor(z)); return s.y[i] + (s.y[i + 1] - s.y[i]) * (z - i); };
  function pill(text, x, y, c) { g.font = '600 13px "DM Sans","DM Fallback",Arial,sans-serif'; g.textBaseline = 'middle'; const m = g.measureText(text).width + 18 + (c ? 13 : 0); x = Math.max(8, Math.min(w - m - 8, x)); y = Math.max(8, Math.min(h - 32, y)); g.fillStyle = C.ink; g.beginPath(); g.roundRect ? g.roundRect(x, y, m, 24, 12) : g.rect(x, y, m, 24); g.fill(); if (c) { g.fillStyle = c; g.beginPath(); g.arc(x + 14, y + 12, 4, 0, 7); g.fill(); } g.fillStyle = C.card; g.fillText(text, x + 9 + (c ? 13 : 0), y + 12.8); return m; }
  const under = (x, d) => .7 * Math.exp(-d / 46) + .1, lit = (x, d) => .3 * bump((x - (mod(T * 120, w + 420) - 60)) / 30) * Math.exp(-d / 90), dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r + 1.8, 0, 7); g.fillStyle = C.card; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
  const colour = () => D[0].pct < 0 ? C.down : C.up, pulse = () => D.forEach((s, n) => { const k = mod(T - from - 1.4 - n * .4, 2.4) / 1.5; if (k < 1) { g.globalAlpha = (1 - k) * .7; g.beginPath(); g.arc(w - 30, py(s.y.at(-1)), 6.5 + k * 15, 0, 7); g.strokeStyle = n ? C.ink : colour(); g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; } });
  function drawPrice() {
    const quiet = rest(), age = T - from; if (hover != null || taps.length || !quiet && age < 1.7) return chart(quiet ? 1 : sat(age / 1.7), quiet ? 1 : sat((age - 1.25) / .35), quiet);
    if (!layer) { layer = document.createElement('canvas'); layer.width = cv.width; layer.height = cv.height; const real = g; g = layer.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); chart(1, 1, true); g = real; }
    g.drawImage(layer, 0, 0, w, h); if (quiet) return;
    const s0 = D[0], x0 = mod(T * 120, w + 420) - 60; each((x, y) => { if (Math.abs(x - x0) > 62 || x > w - 30) return; const d = y - py(at(s0, x)); if (d > 3) { const v = lit(x, d); if (v > .03) put('c', under(x, d) + v, x, y); } }); pour({ c: colour() }); pulse();
  }
  function chart(intro, show, quiet) {
    const end = w - 30, front = end * (1 - Math.pow(1 - intro, 3)), s0 = D[0], col = colour(); g.lineJoin = g.lineCap = 'round';
    each((x, y) => { let v = quiet ? 0 : ripple(x, y); if (x <= front) { const d = y - py(at(s0, x)); if (d > 3) { v = Math.max(v, under(x, d)); if (!quiet) v += lit(x, d) + (intro < 1 ? .5 * bump((x - front) / 22) : 0); put('c', v, x, y); return; } } if (v > .07) put('i', v, x, y); });
    pour({ c: col, i: C.soft });
    for (let n = D.length - 1; n >= 0; n--) { // the first coin is on top
      const s = D[n]; g.strokeStyle = n ? C.ink : col; g.lineWidth = n ? 2 : 2.8; g.beginPath(); for (let i = 0; i < s.y.length && px(i) <= front; i++) i ? g.lineTo(px(i), py(s.y[i])) : g.moveTo(px(i), py(s.y[i])); if (intro < 1) g.lineTo(front, py(at(s, front))); g.stroke();
    }
    g.font = '500 13px "DM Sans","DM Fallback",Arial,sans-serif'; g.textBaseline = 'middle'; g.fillStyle = C.low; if (hover == null) g.fillText(say('Last 24 hours'), 18, 24);
    // the red light: when the news came, so the price before and after it can be seen
    const ti = (Date.parse(item.at) - s0.t) / s0.step, sx = px(ti);
    if (ti > 2 && ti < s0.y.length - 2 && front > sx) { dot(sx, py(at(s0, sx)), 3.8, C.red); if (hover == null) { dot(22, 44, 3.4, C.red); g.fillStyle = C.low; g.fillText(say('This story'), 32, 44.5); } }
    if (hover != null && intro === 1) { // the price under the finger
      const x = Math.max(0, Math.min(end, hover)), i = Math.round(x / end * (s0.y.length - 1)), X = px(i); g.globalAlpha = .5; g.strokeStyle = C.low; g.lineWidth = 1.5; g.setLineDash([2, 5]); g.beginPath(); g.moveTo(X, 38); g.lineTo(X, h); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      D.forEach((s, n) => dot(X, py(s.y[i]), 4.2, n ? C.ink : col));
      const text = hm(new Date(i === s0.y.length - 1 ? s0.now : s0.t + i * s0.step)) + '   ' + D.map(s => (D.length > 1 ? s.sym + ' ' : '') + usd(s.c[i])).join('   '); g.font = '600 13px "DM Sans","DM Fallback",Arial,sans-serif'; pill(text, X - (g.measureText(text).width + 18) / 2, 12);
      return;
    }
    if (show <= 0) return; if (!quiet) pulse(); g.globalAlpha = show; D.forEach((s, n) => dot(end, py(s.y.at(-1)), 4.2, n ? C.ink : col));
    const top = D.length > 1 && D[1].y.at(-1) > s0.y.at(-1) ? [D[1], s0] : D;
    top.forEach((s, n) => { // the upper coin has its price above the lines, the lower one below them
      const text = `${s.sym} ${usd(s.price)} ${chg(s.pct)}`; g.font = '600 13px "DM Sans","DM Fallback",Arial,sans-serif'; const m = g.measureText(text).width + (s === s0 ? 31 : 18), x = w - m - 10, ys = []; for (let q = x - 4; q <= w; q += 6) for (const z of n ? [s] : D) ys.push(py(at(z, Math.min(q, end))));
      pill(text, x, n ? Math.max(...ys) + 13 : Math.min(...ys) - 37, s === s0 ? col : null);
    });
    g.globalAlpha = 1;
  }
  function draw(now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.drawImage(dim, 0, 0, w, h); if (D) drawPrice(); else if (want.length && D0 !== false) { // waiting for the price: only the light that walks over the board
      const x0 = mod(T * 240, w + 200) - 100; each((x, y) => { const v = .5 * bump((x - x0) / 34); if (v > .07) put('i', v, x, y); }); pour({ i: C.soft });
    } else drawSign();
  }
  function loop(now) {
    raf = 0; if (!cv.isConnected) return void (ac.abort(), io.disconnect(), ro.disconnect()); if (!near || document.hidden) { last = 0; return; }
    const dt = last ? now - last : 16; if (dt >= (T < 2.2 ? 12 : 30) || !last) { T += Math.min(dt, 90) / 1000; last = now; taps = taps.filter(q => T - q.t < 1.3); draw(now); }
    if (!rest()) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }, io = new IntersectionObserver(x => { near = x[x.length - 1].isIntersecting; if (near) wake(); }, { threshold: .08 });
  const ro = new ResizeObserver(() => { const b = cv.getBoundingClientRect(); if (b.width && (Math.abs(b.width - w) > 1 || Math.abs(b.height - h) > 1)) { size(); wake(); } });
  const again = () => { layer = null; wake(); }; css(); size(); io.observe(cv); ro.observe(cv);
  document.addEventListener('theme', () => { css(); size(); wake(); }, sig); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }, sig); calm.addEventListener('change', again, sig); if (document.fonts) document.fonts.ready.then(again);

  // the price is loaded at once and again every minute while the picture is on the screen
  async function price() {
    if (!cv.isConnected) return; if (near || !D) try {
      const j = await get('/api/chart?s=' + want.join(',')), l = want.map(k => j.data[k]).filter(s => s && s.c.length > 20); if (!l.length) throw 0;
      const d = l.map(s => { const o = s.c[0], price = s.c.at(-1); return { ...s, t: Date.parse(s.t), step: s.step * 1000, now: Date.parse(s.at), price, pct: Number.isFinite(s.chg) ? s.chg : (price / o - 1) * 100, y: s.c.map(v => (v / o - 1) * 100) }; }); Object.assign(d, fit(d)); if (!D) from = T; D = d; layer = null;
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Price of the last 24 hours. ' + d.map(s => `${s.name} ${usd(s.price)}, ${s.pct < 0 ? 'down' : 'up'} ${Math.abs(s.pct).toFixed(1)} percent`).join('. ')); wake();
    } catch { if (!D) { D0 = false; T = 0; wake(); } }
    setTimeout(price, 6e4);
  }
  if (want.length) price(); cv.setAttribute('aria-hidden', want.length ? 'false' : 'true');

  // a finger or the mouse: the price at that moment, a small wave on the signs; a tap opens the story
  let down = null;
  cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (D && (e.pointerType === 'mouse' || down)) { hover = x; if (rest()) wake(); } else if (!D && !rest() && (!taps.length || hyp(taps.at(-1).x - x, taps.at(-1).y - y) > 42)) { taps.push({ x, y, t: T }); if (taps.length > 5) taps.shift(); } if (down) down.m = Math.max(down.m, Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y)); });
  cv.addEventListener('pointerdown', e => { const b = cv.getBoundingClientRect(); down = { x: e.clientX, y: e.clientY, m: 0 }; if (!rest()) taps.push({ x: e.clientX - b.left, y: e.clientY - b.top, t: T }); });
  const off = () => { hover = null; if (rest()) wake(); }; cv.addEventListener('pointerup', e => { const d = down; down = null; if (e.pointerType !== 'mouse') off(); if (d && d.m < 7 && onTap) onTap(); }); cv.addEventListener('pointercancel', () => { down = null; off(); }); cv.addEventListener('pointerleave', () => { if (!down) off(); });

  // moving pictures need a way to stop them
  if (!calm.matches) { const b = document.createElement('button'), say = () => { b.setAttribute('aria-label', hold ? 'Play the animation' : 'Pause the animation'); b.classList.toggle('off', hold); }; b.type = 'button'; b.className = 'still'; b.innerHTML = `<svg class="i" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">${MOTION}</svg>`; say(); b.onclick = () => { hold = !hold; store.set('in_still', hold); say(); wake(); }; box.append(b); }
  return true;
}; })();
