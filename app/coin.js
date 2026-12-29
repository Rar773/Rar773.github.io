// The price of a coin with our headlines as red dots: a day, a week or a month (30 Dec 2026). ticker.js runs before and brings T.
(() => {
  const box = $('#cc'); if (!box) return; const plot = $('.pl', box), yl = $('.yl', box), xl = $('.xl', box), say = $('.ccn', box), hint = $('.ccw', box), seg = $('.seg', box), DAY = 864e5;
  let days = 7, S = null, N = [], pick = -1, drawn = 0;
  const at = i => i === S.c.length - 1 ? S.now : S.t + i * S.step, x = t => (t - S.t) / (S.now - S.t) * 100, y = v => (S.hi - v) / (S.hi - S.lo) * 100;
  // the price at any moment lies on the line between its two neighbours
  const price = t => { const i = Math.max(0, Math.min(S.c.length - 2, Math.floor((t - S.t) / S.step))), a = at(i), b = at(i + 1); return S.c[i] + (S.c[i + 1] - S.c[i]) * Math.max(0, Math.min(1, (t - a) / (b - a || 1))); };
  // round values for the lines behind: 47,000, 48,000 …
  function ticks(lo, hi) { const p = 10 ** Math.floor(Math.log10((hi - lo) / 5)), l = []; let k = p; for (const q of [1, 2, 2.5, 5, 10, 20]) { k = q * p; if (Math.floor(hi / k) - Math.ceil(lo / k) < 5) break; } for (let v = Math.ceil(lo / k) * k; v <= hi; v += k) l.push(+v.toPrecision(8)); return [l, k]; }
  const places = k => { let n = 0; while (n < 6 && Math.abs(k * 10 ** n - Math.round(k * 10 ** n)) > 1e-7) n++; return n === 1 ? 2 : n; }, money = (v, n) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
  const moment = t => { const d = new Date(t); return days === 1 ? hm(d) : days === 7 ? WD[d.getDay()] + ' ' + hm(d) : MO[d.getMonth()] + ' ' + d.getDate() + ', ' + hm(d); };
  // the days below the picture stand at midnight of the reader, the hours at full hours
  function marks() {
    const l = [], d = new Date(S.t), wide = plot.clientWidth > 520; if (days === 1) { d.setMinutes(0, 0, 0); while (+d <= S.now) { if (+d >= S.t && d.getHours() % (wide ? 3 : 6) === 0) l.push([+d, hm(d)]); d.setHours(d.getHours() + 1); } }
    else { d.setHours(0, 0, 0, 0); const every = days === 7 ? wide ? 1 : 2 : wide ? 4 : 8, end = new Date(S.now); while (+d <= S.now) { const back = dayNo(end) - dayNo(d); if (+d >= S.t && back % every === (days === 7 ? 0 : every / 2)) l.push([+d, days === 7 ? WD[d.getDay()] : MO[d.getMonth()] + ' ' + d.getDate()]); d.setDate(d.getDate() + 1); } }
    return days === 7 ? l : l.filter(([t]) => x(t) > 6 && x(t) < 94); // "12:00 AM" at the edge would run into the next one
  }
  function draw() {
    const lo0 = Math.min(...S.c), hi0 = Math.max(...S.c), room = Math.max(hi0 - lo0, hi0 * .004); S.lo = lo0 - room * .1; S.hi = hi0 + room * .1; const [tk, k] = ticks(S.lo, S.hi), dec = places(k), pts = S.c.map((v, i) => x(at(i)).toFixed(2) + ' ' + y(v).toFixed(2)), new1 = drawn !== days; drawn = days;
    plot.innerHTML = `${tk.map(v => `<i class="gl" style="top:${y(v)}%"></i>`).join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"${new1 && !calm.matches ? ' class="run"' : ''}><path class="ar" d="M${pts.join('L')}L100 100L0 100Z"/><path class="ln" d="M${pts.join('L')}"/></svg><i class="hl" hidden></i>${N.map((n, i) => { const t = Date.parse(n.at); return `<i class="dot${n.big ? ' big' : ''}${new1 && !calm.matches ? ' pop' : ''}" data-i="${i}" style="left:${x(t).toFixed(2)}%;top:${y(price(t)).toFixed(2)}%;--d:${Math.round(x(t) * 8)}ms"></i>`; }).join('')}<i class="dot now" style="left:100%;top:${y(S.c.at(-1)).toFixed(2)}%"></i><div class="tip" hidden></div>`;
    yl.innerHTML = `<b>${tk.map(v => money(v, dec)).sort((a, b) => b.length - a.length)[0] || ''}</b>` + tk.map(v => `<span style="top:${y(v)}%">${money(v, dec)}</span>`).join(''); const m = marks(); xl.innerHTML = m.map(([t, s]) => { const p = x(t); return `<span class="${p < 6 ? 'f' : p > 94 ? 'z' : ''}" style="left:${p.toFixed(2)}%">${s}</span>`; }).join('');
    choose(pick, true);
  }
  // the headline of the chosen dot stands below the picture
  function choose(i, still) {
    const n = N[i]; say.hidden = hint.hidden = !N.length; if (!n) return; if (i === pick && !still) return; pick = i; for (const d of $$('.dot[data-i]', plot)) d.classList.toggle('on', Number(d.dataset.i) === i);
    const d = new Date(n.at); $('.ccl', say).innerHTML = `<span class="kick">${n.big ? '<b>Big news</b>, ' : ''}<time datetime="${n.at}">${dayNo(new Date()) === dayNo(d) ? 'today ' + hm(d) : days === 30 || dayNo(new Date()) - dayNo(d) > 6 ? MO[d.getMonth()] + ' ' + d.getDate() + ', ' + hm(d) : WD[d.getDay()] + ' ' + hm(d)}</time></span><a href="${storyUrl(n.id)}">${esc(n.title)}</a>`; const [a, b] = $$('.ib', say); a.disabled = i === 0; b.disabled = i === N.length - 1;
  }
  const tip = () => $('.tip', plot), line = () => $('.hl', plot);
  function off() { if (tip()) tip().hidden = line().hidden = true; }
  function touch(e) {
    if (!S) return; const r = plot.getBoundingClientRect(), p = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); let i = 0; for (let k = 1; k < S.c.length; k++) if (Math.abs(x(at(k)) - p) < Math.abs(x(at(i)) - p)) i = k;
    let best = -1, far = 26 / r.width * 100; N.forEach((n, k) => { const q = Math.abs(x(Date.parse(n.at)) - p); if (q < far) { far = q; best = k; } }); if (best >= 0) choose(best);
    const X = x(at(i)), t = tip(), h = line(); t.hidden = h.hidden = false; h.style.left = X + '%'; t.innerHTML = `<b>${usd(S.c[i])}</b><span>${moment(at(i))}</span>`; const w = r.width, tw = t.offsetWidth; t.style.left = Math.max(0, Math.min(w - tw, w * X / 100 - tw / 2)) + 'px'; t.style.top = y(S.c[i]) < 42 ? r.height * .62 + 'px' : '0px';
  }
  plot.addEventListener('pointermove', touch); plot.addEventListener('pointerdown', touch); plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(); }); document.addEventListener('pointerdown', e => { if (!plot.contains(e.target)) off(); });
  plot.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k && N.length) { e.preventDefault(); choose(Math.max(0, Math.min(N.length - 1, pick + k))); } });
  const [prev, next] = $$('.ib', say); prev.onclick = () => choose(Math.max(0, pick - 1)); next.onclick = () => choose(Math.min(N.length - 1, pick + 1));
  async function load(d, by) { // by: the reader pressed the button
    const path = `/api/chart?s=${T}&d=${d}&n=1`; if (by) box.classList.add('busy');
    try {
      const put = j => { if (d !== days) return; const s = j.data[T]; if (!s || s.c.length < 20) throw 0; const had = N[pick] && N[pick].id, open = tip() && !tip().hidden; if (open && !by) return; /* nothing moves under the finger */ S = { ...s, t: Date.parse(s.t), step: s.step * 1000, now: Date.parse(s.at) }; N = (j.data.news || []).filter(n => Date.parse(n.at) >= S.t && Date.parse(n.at) <= S.now); const k = N.findIndex(n => n.id === had); pick = k >= 0 ? k : N.length - 1; box.hidden = false; draw(); };
      const old = mem.read(path); if (old && (by || !S)) put(old); const j = await get(path); mem.write(path, j); put(j);
    } catch { if (!S) box.hidden = true; else if (by) toast('The chart is not loading. Try again in a moment.'); } finally { box.classList.remove('busy'); }
  }
  seg.onclick = e => { const b = e.target.closest('button'); if (!b || Number(b.dataset.d) === days) return; days = Number(b.dataset.d); for (const q of $$('button', seg)) q.setAttribute('aria-pressed', q === b); load(days, true); };
  load(days); every(() => load(days), 12e4); let w0 = plot.clientWidth; addEventListener('resize', () => { if (S && Math.abs(plot.clientWidth - w0) > 30) { w0 = plot.clientWidth; draw(); } });
})();
