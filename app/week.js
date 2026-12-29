// The week ahead: our text of the weekend in five parts. Written on Saturday; on Sunday it gets the values that are expected for the numbers
/*week:start*/
// The page builder (tools/build.mjs) writes the same text into the page, so that search engines and readers without JavaScript get it whole.
// h = the shared functions, time = how a moment is written (the reader's own time or New York), on = the day it was written
// more = { funds: the report of the big funds and moc: the closing orders the text speaks of (weekMore), day: the date of a moment, New York's or the reader's }: drawn above the words (30 Dec 2026)
function weekHtml(w, h, time, on, more = {}) {
  const HEADS = [[/^Positioning/i, 'What big funds did'], [/^\w+day close/i, 'How the week ended'], [/^Key events/i, 'What to watch'], [/^Biggest risk/i, 'The biggest risk'], [/^Bottom line/i, 'In short']], { esc, clear, numName, nyDate, nyDay, askHtml, dayBox, fundsHtml, ordersHtml } = h;
  const l = String(w.content).split(/\n\s*\n/).map(b => b.replace(/^[^\p{L}\p{N}"“$]+/u, '').trim()).filter(b => b && !/^NASDAQ WEEK AHEAD$/i.test(b)).map(b => { const h = HEADS.find(x => x[0].test(b)), t = b.replace(/^[^:\n]{3,24}:\s*/, h ? '' : '$&'); return [h ? h[1] : '', t]; });
  const at = n => l.findIndex(x => x[0] === n), order = [at('In short'), at('What to watch'), ...l.keys()].filter((i, k, a) => i >= 0 && a.indexOf(i) === k).map(i => l[i]);
  const ask = askHtml('week'), days = order.some(x => x[0] === 'What to watch');
  // "Wed 8:30 AM ET — Core PCE Price Index m/m (fc 0.2%, prev 0.3%)" → a line with the day and time: the first such day in New York after the text was written
  const moment = (wd, h, m, ap) => { h = Number(h); if (ap) h = h % 12 + (ap === 'P' ? 12 : 0); else if (h < 7) h += 12; for (let i = 0; i < 9; i++) { const d = new Date(Date.parse(w.created_at) + i * 864e5); if (nyDate(d, { weekday: 'short' }) !== wd) continue; const [y, mo, da] = nyDay(d).split('-').map(Number); for (const off of [4, 5]) { const t = new Date(Date.UTC(y, mo - 1, da, h + off, m)); if (Number(t.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' })) === h && t > new Date(w.created_at)) return t; } } return null; };
  const LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const full = t => t.replace(/(\d[\d.,]*)([KMBT])\b/g, (x, n, u) => u === 'K' ? Math.round(Number(n.replace(/,/g, '')) * 1e3).toLocaleString('en-US') : `${n} ${{ M: 'million', B: 'billion', T: 'trillion' }[u]}`); // 189K → 189,000, as in the calendar
  const small = t => t ? `<small>${esc(full(t.replace(/\bfc\b/, 'expected').replace(/\bprev\b/, 'last time')))}</small>` : '';
  // the five trading days: the coming ones when the text was written at a weekend, otherwise those of its week
  const d0 = Date.parse(nyDay(w.created_at) + 'T12:00:00Z'), n0 = new Date(d0).getUTCDay(), iso = i => new Date(d0 + ((n0 === 6 ? 2 : n0 === 0 ? 1 : 1 - n0) + i) * 864e5).toISOString().slice(0, 10), marks = {}, mark = (k, x) => { marks[k] = { ...marks[k], ...x }; };
  const strip = () => `<div class="wk5" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<div><span class="dw">${Object.keys(LONG)[i]}</span>${dayBox({ n: Number(iso(i).slice(8)), ...marks[iso(i)] })}</div>`).join('')}</div>`;
  const line = s => {
    let m = s.match(/^(\w{3})(?:,? \w{3} \d{1,2})?,? (\d{1,2}):(\d{2})(?: ?([AP])\.?M\.?)? ET\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); const t = m && moment(m[1], m[2], Number(m[3]), m[4]), big = m && /inflation|jobs report|interest rate decision|producer prices|retail sales/i.test(numName(m[5])); // red on the same days as in the calendar
    if (t) mark((more.day || nyDay)(t), big ? { big: 1 } : { some: 1 });
    if (t) return `<li><b>${time(t)}</b><span>${esc(numName(m[5]))}${small(m[6])}</span></li>`;
    m = s.match(/^(\w{3})(?:,? \w{3} \d{1,2})?\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); if (m && LONG[m[1]]) mark(iso(Object.keys(LONG).indexOf(m[1])), /\bclosed\b/i.test(m[2]) ? { shut: 1 } : { some: 1 });
    if (m && LONG[m[1]]) return `<li><b>${LONG[m[1]]}</b><span>${esc(m[2])}${small(m[3])}</span></li>`; // a day without trading
    return `<li><span>${esc(s)}</span></li>`;
  };
  const list = t => { const l = t.split('\n').filter(Boolean).map(line).join(''); return strip() + `<ul class="when">${l}</ul>`; }, pic = { 'What big funds did': () => more.funds ? fundsHtml(more.funds) : '', 'How the week ended': () => more.moc ? `<div class="card">${ordersHtml(more.moc)}</div>` : '' };
  return `<p class="kick" style="margin-bottom:14px">Written on ${on}</p>` + order.map(([h, t], i) => `<section class="${i ? 'part' : 'card'}">${h ? `<h2 class="s">${h}</h2>` : ''}${pic[h] ? pic[h]() : ''}${h === 'What to watch' && /^\w{3}\b[^\n]{0,24} (?:ET\s*)?[—–-] /.test(t) ? list(t) : `<p>${esc(clear(t).replace(/[^\p{L}\p{N}.!?%")”]+$/u, ''))}</p>`}</section>${h === 'What to watch' ? ask : ''}`).join('') + (days ? '' : ask);
}
// the report and the closing orders the text was written from: the last ones before it
const weekMore = (w, funds, moc) => { const at = Date.parse(w.created_at), last = (l, days) => (l || []).find(x => { const t = Date.parse(x.created_at); return t <= at && t > at - days * 864e5; }); return { funds: last(funds, 10), moc: last(moc, 4) }; };
/*week:end*/
// the text that came with the page stands until the fresh one is here (hidden for a moment when the reader has another language)
const weekBox = $('#week'), had = 'still' in weekBox.dataset, mine = t => `<span>${t.toLocaleDateString('en-US', { weekday: 'long' })}</span>, ${hm(t)} your time`, weekDone = () => { weekBox.classList.remove('room'); delete weekBox.dataset.still; };
for (const e of $$('[data-at]', weekBox)) { e.removeAttribute('translate'); e.innerHTML = mine(new Date(e.dataset.at)); } // the reader's own time at once
if (had) setTimeout(weekDone, 1500); // the answer is slow: the text of the page is enough
const ownDay = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()), grown = () => { for (const c of $$('.card', weekBox)) if ($('.bars', c)) grow(c); }; grown();
(async () => {
  try {
    const [a, b, c] = await Promise.all(['/api/weekly?limit=1', '/api/cftc?limit=4', '/api/imbalances?type=MOC&limit=12'].map((p, i) => get(p).catch(e => { if (i) return {}; throw e; }))), w = (a.data || [])[0];
    if (w) { weekBox.innerHTML = weekHtml(w, { esc, clear, numName, nyDate, nyDay, askHtml, dayBox, fundsHtml, ordersHtml }, mine, longDay(new Date(w.created_at)), { ...weekMore(w, b.data, c.data), day: ownDay }); grown(); } else if (!had) weekBox.innerHTML = '<p class="empty">The first look at the week comes on Saturday.</p>';
  } catch { if (!had) weekBox.innerHTML = '<p class="empty">The text is not loading. Try again in a moment.</p>'; }
  weekDone();
})();
