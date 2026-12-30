// Calendar: what is coming up, in plain words, in the reader's own time
let list = [], kind = 'all'; const box = $('#days');
const row = e => { const past = !e.allDay && Date.parse(e.at) < Date.now(); return `<article class="ev${past && !e.actual ? ' over' : ''}"><time datetime="${e.at}">${evTime(e)}</time><div><h3>${esc(e.title)}${e.big ? ' <span class="tag">Big mover</span>' : ''}</h3><p>${esc(e.text)}</p>${e.actual ? `<p class="lt"><b>Now: ${esc(e.actual)}</b>${e.expected ? `, expected ${esc(e.expected)}` : ''}</p>` : e.last || e.expected ? `<p class="lt">${[e.expected && 'Expected: ' + esc(e.expected), e.last && 'Last time: ' + esc(e.last)].filter(Boolean).join('. ')}</p>` : ''}</div>${past ? '<span></span>' : `<button type="button" class="ib" data-remind="${esc(e.id)}" aria-label="Remind me: ${esc(e.title)}">${ico('bell', 20)}</button>`}</article>`; };
const dayOf = e => e.allDay || e.kind === 'earnings' && !e.at ? new Date(e.day + 'T12:00:00') : new Date(e.at);
// five weeks at a glance, beginning on the reader's own first day of a week: red = big mover, a lighter box = other dates, stripes = the US stock market is closed. A tap goes to the day in the list (30 Dec 2026)
const first = (() => { try { const l = new Intl.Locale(navigator.language), w = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; return w.firstDay % 7; } catch { return /-(?:US|CA|JP|KR|TW|BR|MX|IN|AU|IL)$/.test(navigator.language) ? 0 : 1; } })(), cal = $('#cal5');
function weeks(by) {
  const now = new Date(), n0 = dayNo(now), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() - first + 7) % 7, 12); let any = false;
  const boxes = Array.from({ length: 35 }, (_, i) => { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12), k = dayNo(d), l = by.get(k) || [], shut = l.some(e => e.kind === 'hours' && e.allDay), rest = l.filter(e => !(e.kind === 'hours' && e.allDay)); if (l.length) any = true;
    return dayBox({ n: d.getDate(), mo: d.getDate() === 1 || !i ? MO[d.getMonth()] : '', big: l.some(e => e.big), some: rest.length, shut, over: k < n0, today: k === n0, off: !(d.getDay() % 6), go: l.length ? 'd' + k : '', names: l.length ? [longDay(d), ...l.map(e => e.title)] : [] }); });
  cal.innerHTML = `<h2 class="s">The weeks ahead</h2><div class="wk7">${Array.from({ length: 7 }, (_, i) => `<span class="dw">${WD[(first + i) % 7]}</span>`).join('')}${boxes.join('')}</div><p class="lgd"><span><i class="db big"></i><span>Big mover</span></span><span><i class="db some"></i><span>Other dates</span></span><span><i class="db shut"></i><span>US stock market closed</span></span></p>`; cal.classList.remove('room'); cal.hidden = !any;
}
cal.onclick = e => { const b = e.target.closest('[data-go]'), s = b && document.getElementById(b.dataset.go); if (!s) return; s.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); s.classList.remove('hit'); void s.offsetWidth; s.classList.add('hit'); };
function draw() {
  const l = list.filter(e => kind === 'all' || e.kind === kind), by = new Map(); for (const e of l) { const d = dayOf(e), k = dayNo(d); if (k < dayNo(new Date())) continue; by.set(k, [...(by.get(k) || []), e]); }
  box.style.minHeight = 0; weeks(by); box.innerHTML = by.size ? [...by.values()].map((x, i) => `<section class="dsec" id="d${dayNo(dayOf(x[0]))}"><h2 class="s">${dayName(dayOf(x[0]))}</h2><div>${x.map(row).join('')}</div></section>${i === Math.min(1, by.size - 1) && /^(all|data|fed)$/.test(kind) ? askHtml('data') : ''}`).join('') : '<p class="empty">Nothing of this kind in the next weeks.</p>';
}
const got = () => Me.authed() && ASK.data[0].split('|').every(t => Picks.has(t)); // the red button stands on the first screen (30 Dec: 107 readers from an ad in Korea saw none and left); who has these messages already does not need it
function next() {
  const e = list.find(x => !x.allDay && Date.parse(x.at) > Date.now() && (x.big || x.kind === 'hours') && x.kind !== 'options'), n = $('#next'); if (!e) { n.hidden = true; return; } n.hidden = false; const d = new Date(e.at);
  n.innerHTML = `<p class="kick">Next up, ${dayName(d).replace(/^(Today|Tomorrow)$/, m => m.toLowerCase())} at ${hm(d)} your time</p><h2>${esc(e.title)}</h2><p class="cd" id="cd" role="timer" aria-live="off"></p>${got() ? '' : `<button type="button" class="btn go" data-tgterms="${ASK.data[0]}">${ico('tg', 20)}${ASK.data[3]}</button>`}`; next.at = +d; tick();
}
function tick() { const c = $('#cd'); if (!c || !next.at) return; const ms = next.at - Date.now(); if (ms <= 0) { c.innerHTML = 'Happening now'; if (ms < -6e4) next(); return; } const t = cdText(ms).split(/ days? /); c.innerHTML = t.length > 1 ? `${t[0]} <small>${t[0] === '1' ? 'day' : 'days'}</small> ${t[1]}` : t[0]; }
setInterval(tick, 1000);
$('#kinds').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; kind = b.dataset.f; for (const x of $$('#kinds .chip')) x.setAttribute('aria-pressed', x === b); draw(); };
const load = () => show('/api/coming', j => { list = j.data; for (const e of list) EVT[e.id] = e; draw(); next(); }, () => { box.innerHTML = '<p class="empty">The calendar is not loading. Try again in a moment.</p>'; $('#next').hidden = true; });
box.innerHTML = waitRows(9); load(); every(load, 6e4); Live.on(n => { if (n && n.kind === 'economic') load(); });
