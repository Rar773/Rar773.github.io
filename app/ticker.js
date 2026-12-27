// One stock or coin: its price now, a button to follow it, and every headline about it as it comes
const T = $('#main').dataset.t, me = '$' + T, name = Picks.label(me), px = $('#px'), F = $('#fol'), rows = $('#rows'), more = $('#more'), path = '/api/feed?limit=40&ticker=' + T;
let items = [], next = null, room = 12, day = '';
const price = x => { px.innerHTML = `<span>${usd(x.price)}</span><span class="${dir(x.pct)}">${chg(x.pct)}</span>`; px.title = COINS.has(T) ? 'Change in 24 hours' : 'Change against the last closing price'; flash(px, x.price); };
if (COINS.has(T)) { onMarkets(m => { const c = (m.coins || []).find(x => x.sym === T); if (c) price({ price: c.price, pct: c.change24h }); }); loadMarkets(); every(loadMarkets, 6e4); }
else { const q = async () => { try { const x = (await quotesOf([T]))[T]; if (x && x.price) return price(x); } catch {} if (!$('span:not(.sk)', px)) px.hidden = true; }; q(); every(q, 6e4); }
const paintF = () => { const on = Picks.has(me); F.setAttribute('aria-pressed', on); F.innerHTML = ico(on ? 'check' : 'plus', 20) + (on ? 'On my list' : 'Follow'); };
F.onclick = () => { const on = !Picks.has(me); if (on ? !Picks.add(me) : (Picks.drop(me), false)) return; paintF(); toast(on ? name + ' is on your list.' : name + ' is off your list.'); }; paintF();
function paint(fresh = new Set()) { if (day) return; const l = items.slice(0, room).map(i => ({ ...i, tickers: (i.tickers || []).filter(x => x !== T) })); if (l.length) rows.innerHTML = l.map(i => rowHtml(i, opened.has(i.id), fresh.has(i.id), shortDay)).join(''); more.hidden = !next && items.length <= room; loadQuotes(l.flatMap(i => i.tickers)); }
const load = () => show(path, j => { if (!j.data.length) return; const old = new Set(items.map(i => i.id)), end = j.data[j.data.length - 1].id, tail = items.filter(i => i.id < end), fresh = new Set(items.length ? j.data.map(i => i.id).filter(x => !old.has(x) && x > items[0].id) : []); items = [...j.data, ...tail]; if (!tail.length) next = j.next; paint(fresh); });
more.onclick = async () => { room += 20; if (items.length < room && next) { more.disabled = true; try { const j = await get(path + '&before=' + next), have = new Set(items.flatMap(i => [i.id, ...(i.more || []).map(m => m.id)])); items = items.concat(j.data.filter(i => !have.has(i.id))); next = j.next; } catch { toast('Could not load more. Try again.'); } more.disabled = false; } paint(); };
// ---- the news of one past day, also by address: /ticker/NVDA.html?day=2026-12-17 (27 Dec, a question under our post on X)
// The day is the day of the candle: New York for stocks with everything since the closing bell before it, UTC for coins.
const pd = $('#pday');
if (pd) { // a copy of the page from before has no button yet
const now = $('#now'), dn = $('.hrow .dn'), fmt = new Intl.DateTimeFormat('en-CA', { timeZone: COINS.has(T) ? 'UTC' : 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }), noon = d => new Date(d + 'T12:00:00');
let first = '2026-11-24', sums = null; pd.max = fmt.format(new Date());
const col = d => (dayNo(d) === dayNo(noon(day)) ? '' : WD[d.getDay()] + '<br>') + hm(d), dayRows = l => l.map(i => rowHtml({ ...i, tickers: (i.tickers || []).filter(x => x !== T) }, opened.has(i.id), false, col)).join('');
const near = n => { const l = sums ? Object.keys(sums).filter(d => d <= pd.max).sort() : null; if (l) return (n < 0 ? l.filter(d => d < day).pop() : l.find(d => d > day)) || ''; const d = new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); return d < first || d > pd.max ? '' : d; };
function dayHead() { dn.innerHTML = `<button type="button" class="ib" aria-label="Previous day"${near(-1) ? '' : ' disabled'}>${ico('left', 20)}</button><h2 class="s" id="rh">${longDay(noon(day))}</h2><button type="button" class="ib" aria-label="Next day"${near(1) ? '' : ' disabled'}>${ico('right', 20)}</button>`; const [a, b] = $$('.ib', dn); a.onclick = () => openDay(near(-1)); b.onclick = () => openDay(near(1)); }
function address() { const u = new URL(location); day ? u.searchParams.set('day', day) : u.searchParams.delete('day'); history.replaceState(history.state, '', u); }
async function openDay(d) {
  if (!d) return; d = d < first ? first : d > pd.max ? pd.max : d;
  day = d; pd.value = d; now.hidden = false; more.hidden = true; address(); dayHead(); rows.innerHTML = waitRows(5);
  if (!sums) get('/api/days?t=' + T).then(j => { sums = j.data.days; first = pd.min = j.data.first; if (day) dayHead(); }).catch(() => {});
  try {
    const x = (await get(`/api/day?d=${d}&t=${T}`)).data; if (day !== d) return; const part = (h, l, none) => l.length || none ? `<div class="day">${h}</div>` + (l.length ? dayRows(l) : `<p class="empty">${none}</p>`) : '';
    rows.innerHTML = (x.items.length ? dayRows(x.items) : `<p class="empty">No headlines about ${esc(name)} that day.</p>`) + part('After the previous close', x.before) + part('Big news that day', x.big, 'No big news that day.'); loadQuotes([]);
  } catch { if (day === d) { rows.innerHTML = '<p class="empty">The headlines are not loading right now. We keep trying.</p>'; setTimeout(() => day === d && openDay(d), 6e3); } }
}
pd.onclick = () => { try { pd.showPicker(); } catch {} }; pd.onchange = () => { if (!pd.value) return; const d = pd.value; if (document.activeElement === pd && !pd.matches(':active')) pd.blur(); openDay(d); };
now.onclick = () => { day = pd.value = ''; now.hidden = true; address(); dn.innerHTML = '<h2 class="s" id="rh">Latest headlines</h2>'; rows.innerHTML = waitRows(5); paint(); load(); };
{ const d = new URLSearchParams(location.search).get('day') || ''; if (/^20\d\d-\d\d-\d\d$/.test(d)) openDay(d); }
}
load(); Live.on(load); every(load, 6e4);
