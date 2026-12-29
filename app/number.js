// Pages of the important US numbers: /numbers/ (26 Dec 2026). The page itself is written by tools/numbers.mjs in the language of its address; this script
// adds the reader's own time, the countdown, the values under the finger and, when a number comes out, the new result within seconds.
/*num:start*/
// L = language of the page, S = its sentences. The page builder uses the same functions, so a fresh result looks like the rest of the page.
function numFmt(L, S) {
  const q = (t, ...v) => String(t).replace(/\{(\d)\}/g, (_, i) => v[i] ?? ''), LL = L === 'en' ? 'en-US' : L, cap = s => s[0].toLocaleUpperCase(LL) + s.slice(1);
  // the first day of a month: "1er janvier" in French, "1º de janeiro" in Portuguese
  const ONE = { fr: [/(^|[^\d.,:/-])1(?=[ \u00a0](?:janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc))/g, '$11er'], pt: [/(^|[^\d.,:/-])1(?=[ \u00a0]de[ \u00a0](?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez))/g, '$11º'] }[L], first = s => ONE ? s.replace(...ONE) : s;
  const nf = o => { const f = new Intl.NumberFormat(LL, o); return v => f.formatToParts(v).map(p => p.type === 'minusSign' ? '−' : p.value).join('').replace(/(\d)[ \u202f](?=\d{3}(?!\d)|[%$€])/g, '$1\u00a0'); }, df = o => { const f = new Intl.DateTimeFormat(LL, { timeZone: 'UTC', ...o }); return p => first(f.format(new Date((p.length < 8 ? p + '-15' : p) + 'T12:00:00Z'))); };
  const p1 = nf({ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }), p1s = nf({ style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' }), p2 = nf({ style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 }), d2 = nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 }), n0 = nf({ maximumFractionDigits: 0 }), n0s = nf({ maximumFractionDigits: 0, signDisplay: 'exceptZero' }), d1 = nf({ minimumFractionDigits: 1, maximumFractionDigits: 1 }), mio = nf({ notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 2 });
  const F = { pct: v => p1(v / 100), pcts: v => p1s(v / 100), rate: v => p2(v / 100), jobs: n0s, n: n0, mio, ix: d1 };
  const my = df({ month: 'long', year: 'numeric' }), ms = df({ month: 'short', year: 'numeric' }), full = df({ day: 'numeric', month: 'long', year: 'numeric' }), ds = df({ day: 'numeric', month: 'short' });
  const small = (t, low) => low && L !== 'de' ? t[0].toLocaleLowerCase(LL) + t.slice(1) : t;
  // the period a result is about: a month, a quarter ("2026-Q3") or the week that ended on a day
  const per = (p, short, low) => /Q/.test(p) ? q(S.q, p[6], p.slice(0, 4)) : p.length > 7 ? short ? ds(p) : small(q(S.w, full(p)), low) : low ? (short ? ms : my)(p) : cap((short ? ms : my)(p)); // low: inside a sentence
  // the Fed's rate is a range, a quarter of a point wide
  const val = (kind, v) => kind !== 'rate' ? F[kind](v) : /^%/.test(p2(.01)) ? p2((v - .25) / 100) + '–' + d2(v) : d2(v - .25) + '–' + p2(v / 100);
  const cmp = r => r.exp == null ? '' : r.v === r.exp ? S.same : r.v > r.exp ? S.more : S.less;
  const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // the newest result: the period, the value as large as it fits, expected and before
  const head = (kind, r, prev) => { const v = val(kind, r.v), c = cmp(r); return `<p class="kick"><b>${E(per(r.p))}</b></p>${c ? `<p class="ver">${E(c)}</p>` : ''}<p class="big num" style="--n:${[...v].length}">${E(v)}</p><div class="vs">${r.exp != null ? `<div><span>${E(S.exp)}</span><b class="num">${E(val(kind, r.exp))}</b></div>` : ''}${prev ? `<div><span>${E(per(prev.p))}</span><b class="num">${E(val(kind, prev.v))}</b></div>` : ''}</div>`; };
  // the next date: the day, and the time in New York
  const ny = o => { const f = new Intl.DateTimeFormat(LL, { timeZone: 'America/New_York', ...o }); return iso => first(f.format(new Date(iso))); }, dl = ny({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), tl = ny({ hour: 'numeric', minute: '2-digit' }), long = iso => cap(dl(iso)), inNY = iso => q(S.ny, tl(iso));
  return { q, val, per, head, cap, full, df, LL, cmp, long, inNY, first, clock: tl };
}
/*num:end*/
(() => {
  const nd = document.getElementById('nd'); if (!nd) return; const N = JSON.parse(nd.textContent), F = numFmt(N.L, N.S), S = N.S, LL = F.LL;
  const lf = o => new Intl.DateTimeFormat(LL, o), h12 = N.L === 'en' && /^h1[12]$/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle), hm = d => lf(h12 ? { hour: 'numeric', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d), /* am and pm only for readers whose browser writes them */ same = (a, b) => a.toDateString() === b.toDateString();
  // ---- the reader's own time next to every date; far from New York the day can be another one
  const own = d => F.q(S.your, hm(d)), nyWall = d => new Date(d.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  function times(root = document) { for (const t of root.querySelectorAll('time[data-o]')) { const d = new Date(t.dateTime); if (isNaN(d)) continue; const home = same(d, nyWall(d)) && hm(d) === hm(nyWall(d)); t.hidden = home; const other = !same(new Date(d.getFullYear(), d.getMonth(), d.getDate()), new Date(nyWall(d).getFullYear(), nyWall(d).getMonth(), nyWall(d).getDate())); t.textContent = t.dataset.o === 't' ? hm(d) : (t.dataset.p || '') + (other ? F.first(lf({ weekday: 'short', day: 'numeric', month: 'short' }).format(d)) + ', ' : '') + own(d); } }
  times();
  // ---- countdown to the next result
  const cd = document.getElementById('cd'), two = n => String(n).padStart(2, '0'), days = new Intl.NumberFormat(LL, { style: 'unit', unit: 'day', unitDisplay: 'long' }); let at = N.next ? Date.parse(N.next) : 0;
  function tick() { if (!cd || !at) return; const ms = at - Date.now(); cd.hidden = ms < -3600e3; if (ms <= 0) { cd.textContent = S.soon; return; } const s = Math.floor(ms / 1e3), d = Math.floor(s / 86400), t = two(Math.floor(s % 86400 / 3600)) + ':' + two(Math.floor(s % 3600 / 60)) + ':' + two(s % 60); cd.textContent = d ? days.format(d).replace(/ (?=日)/, '') + ' ' + t : t; }
  if (cd && at) { cd.hidden = false; tick(); setInterval(tick, 1000); }
  // ---- the values of the chart under the finger, the mouse or the arrow keys
  const plot = document.querySelector('.nc .pl');
  if (plot && N.tips) {
    const tip = plot.querySelector('.tip'), line = plot.querySelector('.hl'), pts = N.tips; let on = -1;
    const go = i => { i = Math.max(0, Math.min(pts.length - 1, i)); on = i; const [x, y, v, p, e] = pts[i]; tip.hidden = line.hidden = false; tip.replaceChildren(...[['b', v], ['span', p], e && ['span', e]].filter(Boolean).map(([t, s]) => { const el = document.createElement(t); el.textContent = s; return el; })); line.style.left = x + '%'; const w = plot.clientWidth, tw = tip.offsetWidth, px = w * x / 100; tip.style.left = Math.max(0, Math.min(w - tw, px - tw / 2)) + 'px'; tip.style.top = (y != null && y < 42 ? plot.clientHeight * y / 100 + 14 : 0) + 'px'; for (const b of plot.querySelectorAll('.b')) b.classList.toggle('on', Number(b.dataset.i) === i); };
    const off = () => { on = -1; tip.hidden = line.hidden = true; for (const b of plot.querySelectorAll('.b.on')) b.classList.remove('on'); }, near = e => { const r = plot.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100; let best = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(pts[best][0] - x)) best = i; }); go(best); };
    plot.addEventListener('pointermove', near); plot.addEventListener('pointerdown', near); plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(); }); document.addEventListener('pointerdown', e => { if (!plot.contains(e.target)) off(); });
    plot.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); go(on < 0 ? pts.length - 1 : on + k); } else if (e.key === 'Escape') off(); }); plot.addEventListener('focus', () => { if (on < 0 && plot.matches(':focus-visible')) go(pts.length - 1); }); plot.addEventListener('blur', off);
  }
  // ---- a new result: the page asks every few seconds around the minute it comes out, otherwise once when it is opened
  const box = document.getElementById('nh');
  if (box && N.k) {
    let last = N.p, busy = false;
    const look = async () => { if (busy) return; busy = true; try { const r = await fetch(N.api + '/api/number?k=' + N.k).then(x => x.json()), n = r.success && r.data; if (n && n.rows[0]) { const key = n.rows[0].p + '|' + n.rows[0].v; if (n.rows[0].p >= last.split('|')[0] && key !== last) { last = key; const c = document.querySelector('.nc'); box.innerHTML = F.head(N.kind, n.rows[0], n.prev); box.classList.add('fresh'); if (c && n.rows[0].p > N.tipsTo) c.hidden = true; for (const [k, l] of Object.entries(n.more || {})) { const e = document.querySelector(`[data-part="${k}"]`); if (e && l[0]) e.textContent = F.val(N.parts[k], l[0][1]); } } if (n.next && Date.parse(n.next.at) > at + 36e5) { at = Date.parse(n.next.at); const x = document.querySelector('.nx'); x.querySelector('.kick').textContent = S.next + (N.kind === 'rate' ? '' : ': ' + F.per(n.next.p)); x.querySelector('h2').textContent = F.long(n.next.at); const nt = x.querySelector('.note'), tm = nt.querySelector('time'); tm.dateTime = n.next.at; nt.replaceChildren(F.inNY(n.next.at), tm); times(x); tick(); } } } catch {} finally { busy = false; } };
    look(); setInterval(() => { const ms = at - Date.now(); if (at && ms < 90e3 && ms > -900e3 && !document.hidden) look(); }, 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  }
  // ---- the year at a glance: one kind of number or all
  const fl = document.getElementById('nf');
  if (fl) fl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of fl.children) x.setAttribute('aria-pressed', x === b); const k = b.dataset.f; for (const r of document.querySelectorAll('.cy [data-g]')) r.hidden = !!k && r.dataset.g !== k; for (const m of document.querySelectorAll('.cy section')) m.hidden = ![...m.querySelectorAll('[data-g]')].some(r => !r.hidden); });
  // days that are over step back
  const today = nyWall(new Date()), z2 = n => String(n).padStart(2, '0'), key0 = today.getFullYear() + '-' + z2(today.getMonth() + 1) + '-' + z2(today.getDate());
  for (const e of document.querySelectorAll('.hr[data-d]')) if (e.dataset.d < key0) e.classList.add('gone'); for (const e of document.querySelectorAll('.cr')) if (Date.parse(e.querySelector('time').dateTime) < Date.now() - 36e5) e.classList.add('gone');
  // ---- the parts of a trading day on the reader's clock, the one that runs now gets a mark
  const ses = document.querySelectorAll('.ses');
  if (ses.length) {
    const z = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()), trades = d => d.getDay() % 6 !== 0 && !N.off.includes(key(d));
    const show = () => {
      const now = new Date(), ny = nyWall(now), m = ny.getHours() * 60 + ny.getMinutes(), base = now.getTime() - (m * 60 + now.getSeconds()) * 1e3 - now.getMilliseconds(), next = new Date(ny); next.setDate(next.getDate() + 1); const end = N.half.includes(key(ny)) ? 780 : 960;
      const on = m >= 1260 ? (trades(next) ? 'night' : '') : !trades(ny) ? '' : m < 240 ? 'night' : m < 570 ? 'pre' : m < end ? 'main' : m < (end === 780 ? 1020 : 1200) ? 'post' : '';
      for (const e of ses) { const k = e.dataset.s, a = k === 'moc' ? end - 10 : +e.dataset.a, b = k === 'moc' ? end : +e.dataset.b, /* the orders for the closing price come earlier on short days */ t = x => hm(new Date(base + x * 6e4)).replace(/^0(?=\d)/, ''), em = e.querySelector('em'); em.textContent = t(a) + ' – ' + t(b); const run = /^mo[oc]$/.test(k) ? trades(ny) && m >= a && m < b : k === on; e.classList.toggle('on', run); let n = e.querySelector('.nw'); if (run && !n) { n = document.createElement('i'); n.className = 'nw'; n.textContent = S.now; e.querySelector('b').append(' ', n); } else if (!run && n) n.remove(); }
    }; show(); setInterval(show, 30e3);
  }
  // ---- is Wall Street open? hours of New York, days off and short days from the page
  const op = document.getElementById('open');
  if (op && N.off) {
    const show = () => {
      const now = new Date(), ny = nyWall(now), z = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()), free = d => d.getDay() % 6 === 0 || N.off.includes(key(d)), close = d => N.half.includes(key(d)) ? 13 : 16, m = ny.getHours() * 60 + ny.getMinutes(), shift = now - ny; let txt, sub, d = new Date(ny);
      const real = (day, h, mi) => { const guess = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, mi).getTime() + shift, g = nyWall(new Date(guess)); return new Date(guess - ((g.getHours() - h) * 60 + g.getMinutes() - mi) * 6e4); };
      if (!free(ny) && m >= 570 && m < close(ny) * 60) { txt = S.isopen; sub = F.q(S.closes, hm(real(ny, close(ny), 0))); } else { txt = S.isclosed; if (!(!free(ny) && m < 570)) do d.setDate(d.getDate() + 1); while (free(d)); const o = real(d, 9, 30); sub = F.q(S.opens, lf({ weekday: 'long', day: 'numeric', month: 'long' }).format(o) + (/^(?:ja|zh)/.test(N.L) ? ' ' : ', ') + hm(o)); }
      op.querySelector('b').textContent = txt; op.querySelector('span').textContent = sub; op.dataset.on = txt === S.isopen ? 1 : 0;
    }; show(); setInterval(show, 30e3);
  }
})();
