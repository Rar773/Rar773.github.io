// The week ahead: our text of the weekend in five parts. Written on Saturday; on Sunday it gets the values that are expected for the numbers
const HEADS = [[/^Positioning/i, 'What big funds did'], [/^\w+day close/i, 'How the week ended'], [/^Key events/i, 'What to watch'], [/^Biggest risk/i, 'The biggest risk'], [/^Bottom line/i, 'In short']];
show('/api/weekly?limit=1', j => {
  const w = (j.data || [])[0], box = $('#week'); if (!w) { box.innerHTML = '<p class="empty">The first look at the week comes on Saturday.</p>'; return; }
  const l = String(w.content).split(/\n\s*\n/).map(b => b.replace(/^[^\p{L}\p{N}"“$]+/u, '').trim()).filter(b => b && !/^NASDAQ WEEK AHEAD$/i.test(b)).map(b => { const h = HEADS.find(x => x[0].test(b)), t = b.replace(/^[^:\n]{3,24}:\s*/, h ? '' : '$&'); return [h ? h[1] : '', t]; });
  const last = l.findIndex(x => x[0] === 'In short'), order = last > 0 ? [l[last], ...l.filter((_, i) => i !== last)] : l;
  // "Wed 8:30 AM ET — Core PCE Price Index m/m (fc 0.2%, prev 0.3%)" → a line with the reader's own day and time: the first such day in New York after the text was written
  const moment = (wd, h, m, ap) => { h = Number(h); if (ap) h = h % 12 + (ap === 'P' ? 12 : 0); else if (h < 7) h += 12; for (let i = 0; i < 9; i++) { const d = new Date(Date.parse(w.created_at) + i * 864e5); if (nyDate(d, { weekday: 'short' }) !== wd) continue; const [y, mo, da] = nyDay(d).split('-').map(Number); for (const off of [4, 5]) { const t = new Date(Date.UTC(y, mo - 1, da, h + off, m)); if (Number(t.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' })) === h && t > new Date(w.created_at)) return t; } } return null; };
  const LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }, day = d => d.toLocaleDateString('en-US', { weekday: 'long' });
  const small = t => t ? `<small>${esc(t.replace(/\bfc\b/, 'expected').replace(/\bprev\b/, 'last time'))}</small>` : '';
  const line = s => {
    let m = s.match(/^(\w{3})(?:,? \w{3} \d{1,2})?,? (\d{1,2}):(\d{2})(?: ?([AP])\.?M\.?)? ET\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); const t = m && moment(m[1], m[2], Number(m[3]), m[4]);
    if (t) return `<li><b><span>${day(t)}</span>, ${hm(t)} your time</b><span>${esc(numName(m[5]))}${small(m[6])}</span></li>`;
    m = s.match(/^(\w{3})(?:,? \w{3} \d{1,2})?\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); if (m && LONG[m[1]]) return `<li><b>${LONG[m[1]]}</b><span>${esc(m[2])}${small(m[3])}</span></li>`; // a day without trading
    return `<li><span>${esc(s)}</span></li>`;
  };
  box.innerHTML = `<p class="kick" style="margin-bottom:14px">Written on ${longDay(new Date(w.created_at))}</p>` + order.map(([h, t], i) => `<section class="${i ? 'part' : 'card'}">${h ? `<h2 class="s">${h}</h2>` : ''}${h === 'What to watch' && /^\w{3}\b[^\n]{0,24} (?:ET\s*)?[—–-] /.test(t) ? `<ul class="when">${t.split('\n').filter(Boolean).map(line).join('')}</ul>` : `<p>${esc(clear(t).replace(/[^\p{L}\p{N}.!?%")”]+$/u, ''))}</p>`}</section>`).join('');
  $('#week').classList.remove('room');
}, () => { $('#week').classList.remove('room'); $('#week').innerHTML = '<p class="empty">The text is not loading. Try again in a moment.</p>'; });
