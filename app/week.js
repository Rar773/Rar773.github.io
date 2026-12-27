// The week ahead: our text of the weekend in five parts. Written on Saturday; on Sunday it gets the values that are expected for the numbers
/*week:start*/
// The page builder (tools/build.mjs) writes the same text into the page, so that search engines and readers without JavaScript get it whole.
// h = the shared functions, time = how a moment is written (the reader's own time or New York), on = the day it was written
function weekHtml(w, h, time, on) {
  const HEADS = [[/^Positioning/i, 'What big funds did'], [/^\w+day close/i, 'How the week ended'], [/^Key events/i, 'What to watch'], [/^Biggest risk/i, 'The biggest risk'], [/^Bottom line/i, 'In short']], { esc, clear, numName, nyDate, nyDay, ico } = h;
  const l = String(w.content).split(/\n\s*\n/).map(b => b.replace(/^[^\p{L}\p{N}"“$]+/u, '').trim()).filter(b => b && !/^NASDAQ WEEK AHEAD$/i.test(b)).map(b => { const h = HEADS.find(x => x[0].test(b)), t = b.replace(/^[^:\n]{3,24}:\s*/, h ? '' : '$&'); return [h ? h[1] : '', t]; });
  const at = n => l.findIndex(x => x[0] === n), order = [at('In short'), at('What to watch'), ...l.keys()].filter((i, k, a) => i >= 0 && a.indexOf(i) === k).map(i => l[i]);
  // 27 Dec: 153 people came from an ad, read this page and left, there was nothing to press. Now the days stand right below the short answer and under them is a way to get the numbers
  const ask = `<section class="card ask"><h2 class="s">Get these numbers seconds after they are out</h2><p>US numbers and Fed news as a message, with what was expected. Free, in your language.</p><div class="acts stack"><button type="button" class="btn go" data-tgterms="data|fed">${ico('tg', 20)}Send me US numbers on Telegram</button><a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/follow?screen_name=InstantNews73">Follow us on X</a></div></section>`, days = order.some(x => x[0] === 'What to watch');
  // "Wed 8:30 AM ET — Core PCE Price Index m/m (fc 0.2%, prev 0.3%)" → a line with the day and time: the first such day in New York after the text was written
  const moment = (wd, h, m, ap) => { h = Number(h); if (ap) h = h % 12 + (ap === 'P' ? 12 : 0); else if (h < 7) h += 12; for (let i = 0; i < 9; i++) { const d = new Date(Date.parse(w.created_at) + i * 864e5); if (nyDate(d, { weekday: 'short' }) !== wd) continue; const [y, mo, da] = nyDay(d).split('-').map(Number); for (const off of [4, 5]) { const t = new Date(Date.UTC(y, mo - 1, da, h + off, m)); if (Number(t.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' })) === h && t > new Date(w.created_at)) return t; } } return null; };
  const LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const small = t => t ? `<small>${esc(t.replace(/\bfc\b/, 'expected').replace(/\bprev\b/, 'last time'))}</small>` : '';
  const line = s => {
    let m = s.match(/^(\w{3})(?:,? \w{3} \d{1,2})?,? (\d{1,2}):(\d{2})(?: ?([AP])\.?M\.?)? ET\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); const t = m && moment(m[1], m[2], Number(m[3]), m[4]);
    if (t) return `<li><b>${time(t)}</b><span>${esc(numName(m[5]))}${small(m[6])}</span></li>`;
    m = s.match(/^(\w{3})(?:,? \w{3} \d{1,2})?\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); if (m && LONG[m[1]]) return `<li><b>${LONG[m[1]]}</b><span>${esc(m[2])}${small(m[3])}</span></li>`; // a day without trading
    return `<li><span>${esc(s)}</span></li>`;
  };
  return `<p class="kick" style="margin-bottom:14px">Written on ${on}</p>` + order.map(([h, t], i) => `<section class="${i ? 'part' : 'card'}">${h ? `<h2 class="s">${h}</h2>` : ''}${h === 'What to watch' && /^\w{3}\b[^\n]{0,24} (?:ET\s*)?[—–-] /.test(t) ? `<ul class="when">${t.split('\n').filter(Boolean).map(line).join('')}</ul>` : `<p>${esc(clear(t).replace(/[^\p{L}\p{N}.!?%")”]+$/u, ''))}</p>`}</section>${h === 'What to watch' ? ask : ''}`).join('') + (days ? '' : ask);
}
/*week:end*/
// the text that came with the page stands until the fresh one is here (hidden for a moment when the reader has another language)
const weekBox = $('#week'), weekDone = () => { weekBox.classList.remove('room'); delete weekBox.dataset.still; };
show('/api/weekly?limit=1', j => {
  const w = (j.data || [])[0]; if (!w) { if (!('still' in weekBox.dataset)) weekBox.innerHTML = '<p class="empty">The first look at the week comes on Saturday.</p>'; return weekDone(); }
  weekBox.innerHTML = weekHtml(w, { esc, clear, numName, nyDate, nyDay, ico }, t => `<span>${t.toLocaleDateString('en-US', { weekday: 'long' })}</span>, ${hm(t)} your time`, longDay(new Date(w.created_at))); weekDone();
}, () => { if (!('still' in weekBox.dataset)) weekBox.innerHTML = '<p class="empty">The text is not loading. Try again in a moment.</p>'; weekDone(); });
