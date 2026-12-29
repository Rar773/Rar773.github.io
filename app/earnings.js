// Company results: who reports next, what is expected, and how it went. The same rows are built into the page by tools/n24/build.mjs
const pages = new Set($('#tp') ? JSON.parse($('#tp').textContent) : []), box = $('#er'), ny = () => nyDay();
// companies report before the opening bell (9:30 in New York) or after the closing bell (16:00)
const bell = (day, h) => { const g = new Date(day + 'T' + h + ':00-05:00'), d = Number(g.toLocaleTimeString('en-GB', { timeZone: 'America/New_York', hour: '2-digit' }).slice(0, 2)) - Number(h.slice(0, 2)); return new Date(+g - d * 36e5); };
// the day of the reader: after the closing bell on Wednesday in New York it is Thursday morning in Tokyo (29 Dec 2026)
const at = e => e.time === 'bmo' ? bell(e.date, '09:30') : e.time === 'amc' ? bell(e.date, '16:00') : new Date(e.date + 'T12:00:00'), own = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
const time = e => e.time === 'bmo' ? `<small>before</small>${hm(bell(e.date, '09:30'))}` : e.time === 'amc' ? `<small>after</small>${hm(bell(e.date, '16:00'))}` : 'Any time';
const row = e => { const s = '$' + e.symbol, on = Picks.has(s); return erRow(e, time(e), pages.has(e.symbol), `<button type="button" class="ib" data-f="${esc(s)}" aria-pressed="${on}" aria-label="Follow ${esc(firm(e.name))}">${ico(on ? 'check' : 'plus', 20)}</button>`); };
function draw(l) {
  const t = ny(), up = l.filter(e => e.date >= t), old = l.filter(e => e.date < t).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.marketCap || 0) - (a.marketCap || 0)), by = new Map(); for (const e of up) { const k = own(at(e)); by.set(k, [...(by.get(k) || []), e]); }
  box.innerHTML = (by.size ? [...by].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, x]) => `<section class="dsec"><h2 class="s">${dayName(new Date(d + 'T12:00:00'))}</h2><div>${x.map(row).join('')}</div></section>`).join('') : '<p class="empty">No large US company reports in the next two weeks.</p>') + (old.length ? `<section class="dsec"><h2 class="s">Reported in the last days</h2><div>${old.map(row).join('')}</div></section>` : '');
}
box.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const s = b.dataset.f, on = !Picks.has(s); if (on ? !Picks.add(s) : (Picks.drop(s), false)) return; b.setAttribute('aria-pressed', on); b.innerHTML = ico(on ? 'check' : 'plus', 20); toast(on ? Picks.label(s) + ' is on your list.' : Picks.label(s) + ' is off your list.'); };
const load = () => show('/api/earnings?days=14', j => draw(j.data || []), () => { if (!$('.ev', box)) box.innerHTML = '<p class="empty">The dates are not loading. Try again in a moment.</p>'; }); load(); every(load, 3 * 6e4);
