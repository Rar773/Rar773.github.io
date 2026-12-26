// Orders at the bell: the last session, day by day, and every day with a link to its own page
let type = 'MOC', ix = 'sp500', all = [], room = 20;
const ask = new URLSearchParams(location.search).get('view'); if (ask === 'cftc') location.replace(BASE + '/cftc.html'); if (ask === 'outlook') location.replace(BASE + '/week-ahead.html');
const NAME = { sp500: 'S&P 500', nasdaq: 'Nasdaq 100', dow30: 'Dow 30', mag7: 'Big 7 tech' };
const sum = bellSum, day = d => new Date(d + 'T12:00:00');
const days = () => bellDays(all);
function last() {
  const r = all.find(x => x.type === type), c = $('#last'); if (!r) { c.hidden = true; return; } c.hidden = false; const d = new Date(r.created_at);
  $('#oh').textContent = ordersTitle(r); $('#ot').textContent = `${dayName(d).replace(/^(Today|Yesterday)$/, m => m)}, ${hm(d)} your time`; $('#ob').innerHTML = ordersHtml(r); $('#os').innerHTML = `<p>${esc(orderWords(r))}</p>`; $('#os').classList.remove('room'); grow($('#ob'));
}
function chart() {
  const l = days().filter(x => x[type]).slice(0, innerWidth < 700 ? 22 : 40).reverse(), v = l.map(x => Number(x[type][ix]) || 0), hi = Math.max(1, ...v.map(Math.abs)), box = $('#cols');
  box.innerHTML = l.map((x, i) => { const h = Math.max(1.2, 50 * Math.abs(v[i]) / hi); return `<i data-i="${i}" class="${v[i] < 0 ? 'dn' : 'pl'}" style="--i:${i}"><b style="height:${h}%"></b></i>`; }).join(''); box.classList.remove('go'); seen(box, () => requestAnimationFrame(() => box.classList.add('go'))); box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${NAME[ix]}, orders at the ${type === 'MOO' ? 'open' : 'close'} on the last ${l.length} trading days. All numbers are in the list below.`);
  const say = i => { if (!l[i]) return; for (const e of $$('i', box)) e.classList.toggle('on', Number(e.dataset.i) === i); $('#cn').innerHTML = `${longDay(day(l[i].d))}: <b class="${dir(v[i])}">${sum(v[i])}</b> <a href="${BASE}/data/imbalance/${l[i].d}.html">All of that day</a>`; };
  say(l.length - 1); const at = e => { const r = box.getBoundingClientRect(); say(Math.max(0, Math.min(l.length - 1, Math.floor((e.clientX - r.left) / r.width * l.length)))); }; box.onpointerdown = at; box.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) at(e); };
}
function table() { const l = days(); $('#days').innerHTML = bellRows(l.slice(0, room)); $('#more').hidden = l.length <= room; }
$('#seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; type = b.dataset.t; for (const x of $$('#seg button')) x.setAttribute('aria-pressed', x === b); last(); chart(); };
$('#ix').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; ix = b.dataset.f; for (const x of $$('#ix .chip')) x.setAttribute('aria-pressed', x === b); chart(); };
$('#more').onclick = () => { room += 40; table(); };
const load = () => show('/api/imbalances?limit=200', j => { all = j.data || []; if (!all.length) return; last(); chart(); table(); }, () => { $('#ob').innerHTML = '<p class="note">The numbers are not loading. Try again in a moment.</p>'; $('#os').hidden = true; $('#hist').hidden = true; });
load(); Live.on(n => { if (n && n.type === 'imbalance') load(); }); let w = innerWidth; addEventListener('resize', () => { if ((innerWidth < 700) !== (w < 700)) { w = innerWidth; if (all.length) chart(); } });
