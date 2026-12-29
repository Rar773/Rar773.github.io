// Small maps beside the five stories of a day: a piece of the globe with the country of the story in red. They stand still (30 Dec 2026). globe.js runs before.
function mini(cv) {
  const names = cv.dataset.p.split('|').filter(p => GEO[p]), S = cv.clientWidth; if (!names.length || !S || !cv.getContext) return; const g = cv.getContext('2d'), k = Math.min(3, devicePixelRatio || 1), d = dots(), ids = new Set(), V = names.map(n => vec(...GEO[n])), X = d.xyz, own = names.map(n => new Set((n === 'Europe' ? LAND.eu : [n]).map(m => LAND.names.indexOf(m) + 1).filter(Boolean)));
  for (const o of own) for (const i of o) ids.add(i);
  const dot3 = (a, x, y, z) => a[0] * x + a[1] * y + a[2] * z, wide = V.map((v, k) => { let a = 0; for (let i = 0; i < d.n; i++) if (own[k].has(d.own[i])) a = Math.max(a, Math.acos(clamp(dot3(v, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]), -1, 1))); return a; });
  // the smaller country is in the middle (Ukraine, not Russia), a second one far away is left out
  const small = V.filter((v, k) => wide[k] < .4), few = small.length ? small : V, use = few.some(v => dot3(v, ...few[0]) < .75) ? few.slice(0, 1) : few; let c = use.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]); const n = Math.hypot(...c); c = c.map(x => x / n);
  // how close: small countries from near, Russia from far away
  const mid = new Set(use.flatMap(v => [...own[V.indexOf(v)]])); let span = 0, lit = 0; for (let i = 0; i < d.n; i++) if (mid.has(d.own[i])) { lit++; const a = Math.acos(clamp(dot3(c, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]), -1, 1)); if (a < .8) span = Math.max(span, a); } for (const v of use) span = Math.max(span, Math.acos(clamp(dot3(c, ...v), -1, 1)));
  const R = clamp(.34 * S / Math.sin(Math.max(span, .1)), .47 * S, 1.3 * S), lo = Math.atan2(c[0], c[2]), la = Math.asin(c[1]), cl = Math.cos(lo), sl = Math.sin(lo), ca = Math.cos(la), sa = Math.sin(la), css = getComputedStyle(document.documentElement), C = k => css.getPropertyValue(k).trim();
  const at = v => { const x = v[0] * cl - v[2] * sl, z = v[0] * sl + v[2] * cl; return [S / 2 + R * x, S / 2 - R * (v[1] * ca - z * sa), v[1] * sa + z * ca]; };
  cv.width = cv.height = Math.round(S * k); g.setTransform(k, 0, 0, k, 0, 0); g.beginPath(); g.arc(S / 2, S / 2, R, 0, 7); g.fillStyle = C('--sphere'); g.fill();
  const r = Math.max(.62, R * .0098); for (const red of [0, 1, 2]) { g.fillStyle = C(red ? '--logored' : '--dot'); g.globalAlpha = red === 1 ? .5 : 1; /* the other countries of the story are paler */ g.beginPath(); for (let i = 0; i < d.n; i++) { if ((mid.has(d.own[i]) ? 2 : ids.has(d.own[i]) ? 1 : 0) !== red) continue; const [x, y, z] = at([X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]); if (z < .08 || x < -2 || y < -2 || x > S + 2 || y > S + 2) continue; const q = r * (red ? 1.18 : 1); g.moveTo(x + q, y); g.arc(x, y, q, 0, 7); } g.fill(); }
  if (lit < 7 || names.some(n => n !== 'Europe' && !LAND.names.includes(n))) for (const v of use) { const [x, y, z] = at(v); if (z < .1) continue; g.beginPath(); g.arc(x, y, 5.4, 0, 7); g.fillStyle = C('--card'); g.fill(); g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fillStyle = C('--logored'); g.fill(); } // too small for the dots of the land
  cv.dataset.on = 1;
}
const minis = again => { for (const cv of $$('canvas.fp')) { if (again) delete cv.dataset.on; if (!cv.dataset.on && !cv.closest('details:not([open])')) mini(cv); } };
minis(); document.addEventListener('theme', () => minis(true)); document.addEventListener('toggle', () => minis(), true); // earlier days are drawn when they are opened
