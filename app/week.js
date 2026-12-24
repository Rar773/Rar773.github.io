// The week ahead: the Sunday text in five parts
const HEADS = [[/^Positioning/i, 'What big funds did'], [/^Friday close/i, 'How Friday ended'], [/^Key events/i, 'What to watch'], [/^Biggest risk/i, 'The biggest risk'], [/^Bottom line/i, 'In short']];
show('/api/weekly?limit=1', j => {
  const w = (j.data || [])[0], box = $('#week'); if (!w) { box.innerHTML = '<p class="empty">The first look at the week comes on Sunday evening.</p>'; return; }
  const l = String(w.content).split(/\n\s*\n/).map(b => b.replace(/^[^\p{L}\p{N}"“$]+/u, '').trim()).filter(b => b && !/^NASDAQ WEEK AHEAD$/i.test(b)).map(b => { const h = HEADS.find(x => x[0].test(b)), t = b.replace(/^[^:\n]{3,24}:\s*/, h ? '' : '$&'); return [h ? h[1] : '', t]; });
  const last = l.findIndex(x => x[0] === 'In short'), order = last > 0 ? [l[last], ...l.filter((_, i) => i !== last)] : l;
  // "Wed 8:30 ET — Core PCE Price Index m/m (fc 0.2%, prev 0.3%)" → a line of the list
  const line = s => { const m = s.match(/^(\w{3}) (\d{1,2}:\d{2}) ET\s*[—–-]\s*(.+?)(?:\s*\((.*)\))?$/); return m ? `<li><b>${m[1]}, ${m[2]} in New York</b><span>${esc(numName(m[3]))}${m[4] ? `<small>${esc(m[4].replace(/\bfc\b/, 'expected').replace(/\bprev\b/, 'last time'))}</small>` : ''}</span></li>` : `<li><span>${esc(s)}</span></li>`; };
  box.innerHTML = `<p class="kick" style="margin-bottom:14px">Written on ${longDay(new Date(w.created_at))}</p>` + order.map(([h, t], i) => `<section class="${i ? 'part' : 'card'}">${h ? `<h2 class="s">${h}</h2>` : ''}${/\n/.test(t) && h === 'What to watch' ? `<ul class="when">${t.split('\n').filter(Boolean).map(line).join('')}</ul>` : `<p>${esc(clear(t).replace(/[^\p{L}\p{N}.!?%")”]+$/u, ''))}</p>`}</section>`).join('');
  $('#week').classList.remove('room');
}, () => { $('#week').classList.remove('room'); $('#week').innerHTML = '<p class="empty">The text is not loading. Try again in a moment.</p>'; });
