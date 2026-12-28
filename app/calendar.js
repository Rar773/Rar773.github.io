// Calendar: what is coming up, in plain words, in the reader's own time
let list = [], kind = 'all'; const box = $('#days');
const row = e => { const past = !e.allDay && Date.parse(e.at) < Date.now(); return `<article class="ev${past && !e.actual ? ' over' : ''}"><time datetime="${e.at}">${evTime(e)}</time><div><h3>${esc(e.title)}${e.big ? ' <span class="tag">Big mover</span>' : ''}</h3><p>${esc(e.text)}</p>${e.actual ? `<p class="lt"><b>Now: ${esc(e.actual)}</b>${e.expected ? `, expected ${esc(e.expected)}` : ''}</p>` : e.last || e.expected ? `<p class="lt">${[e.expected && 'Expected: ' + esc(e.expected), e.last && 'Last time: ' + esc(e.last)].filter(Boolean).join('. ')}</p>` : ''}</div>${past ? '<span></span>' : `<button type="button" class="ib" data-remind="${esc(e.id)}" aria-label="Remind me: ${esc(e.title)}">${ico('bell', 20)}</button>`}</article>`; };
const dayOf = e => e.allDay || e.kind === 'earnings' && !e.at ? new Date(e.day + 'T12:00:00') : new Date(e.at);
function draw() {
  const l = list.filter(e => kind === 'all' || e.kind === kind), by = new Map(); for (const e of l) { const d = dayOf(e), k = dayNo(d); if (k < dayNo(new Date())) continue; by.set(k, [...(by.get(k) || []), e]); }
  box.style.minHeight = 0; box.innerHTML = by.size ? [...by.values()].map((x, i) => `<section class="dsec"><h2 class="s">${dayName(dayOf(x[0]))}</h2><div>${x.map(row).join('')}</div></section>${i === Math.min(1, by.size - 1) && /^(all|data|fed)$/.test(kind) ? askHtml('data') : ''}`).join('') : '<p class="empty">Nothing of this kind in the next weeks.</p>';
}
function next() {
  const e = list.find(x => !x.allDay && Date.parse(x.at) > Date.now() && (x.big || x.kind === 'hours') && x.kind !== 'options'), n = $('#next'); if (!e) { n.hidden = true; return; } n.hidden = false; const d = new Date(e.at);
  n.innerHTML = `<p class="kick">Next up, ${dayName(d).replace(/^(Today|Tomorrow)$/, m => m.toLowerCase())} at ${hm(d)} your time</p><h2>${esc(e.title)}</h2><p class="cd" id="cd" role="timer" aria-live="off"></p>`; next.at = +d; tick();
}
function tick() { const c = $('#cd'); if (!c || !next.at) return; const ms = next.at - Date.now(); if (ms <= 0) { c.innerHTML = 'Happening now'; if (ms < -6e4) next(); return; } const t = cdText(ms).split(/ days? /); c.innerHTML = t.length > 1 ? `${t[0]} <small>${t[0] === '1' ? 'day' : 'days'}</small> ${t[1]}` : t[0]; }
setInterval(tick, 1000);
$('#kinds').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; kind = b.dataset.f; for (const x of $$('#kinds .chip')) x.setAttribute('aria-pressed', x === b); draw(); };
const load = () => show('/api/coming', j => { list = j.data; for (const e of list) EVT[e.id] = e; draw(); next(); }, () => { box.innerHTML = '<p class="empty">The calendar is not loading. Try again in a moment.</p>'; $('#next').hidden = true; });
box.innerHTML = waitRows(9); load(); every(load, 6e4); Live.on(n => { if (n && n.kind === 'economic') load(); });
