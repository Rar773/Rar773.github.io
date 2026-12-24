// Home: what matters today, the live list, the phone
const now0 = new Date(); $('#date').textContent = longDay(now0);

// ---- one line about what is coming (short session, holiday, the next big number)
const COMING = '/api/coming';
function paintComing(j) {
  const list = j.data || [], t = Date.now(); for (const e of list) EVT[e.id] = e;
  const ahead = list.filter(e => e.allDay ? dayNo(new Date(e.day + 'T12:00:00')) >= dayNo(new Date()) : Date.parse(e.at) > t);
  // a short session or a holiday today or tomorrow, a big number within 40 hours, otherwise simply the next big one
  const hrs = ahead.find(e => e.kind === 'hours' && dayNo(new Date(e.allDay ? e.day + 'T12:00:00' : e.at)) - dayNo(new Date()) <= 1), big = ahead.find(e => e.big && e.kind !== 'options' && e.kind !== 'earnings'), soon = big && Date.parse(big.at) - t, n = hrs && !(big && soon < 3 * 36e5) ? hrs : big || ahead[0], box = $('#notice');
  if (n) {
    const d = new Date(n.at), dd = n.allDay ? new Date(n.day + 'T12:00:00') : d, day = dayName(dd), rel = /^(Today|Tomorrow)$/.test(day), early = n.id.endsWith('-early'), shut = n.id.endsWith('-closed');
    box.removeAttribute('aria-label'); box.innerHTML = ico('clock', 24) + `<span><strong>${early && rel ? 'US stocks close early ' + day.toLowerCase() : shut && rel ? 'US stocks are closed ' + day.toLowerCase() : rel ? esc(n.title) + ' ' + day.toLowerCase() : 'Next big one: ' + esc(n.title)}</strong>${early && rel ? `The bell rings at ${hm(d)} your time.` : shut ? esc(n.text) : rel ? `At ${hm(d)} your time, in <span class="num" data-cd="${n.at}">${cdText(d - t)}</span>.` : `${day}${n.allDay ? '' : ' at ' + hm(d) + ' your time'}.`}</span>` + ico('right', 20);
  } else box.hidden = true;
  $('#coming').innerHTML = ahead.filter(e => e.kind !== 'earnings' || e.big).slice(0, 5).map(e => { const d = new Date(e.allDay ? e.day + 'T12:00:00' : e.at), n = dayNo(d) - dayNo(new Date()), dn = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : WD[d.getDay()] + ' ' + d.getDate() + ' ' + MO[d.getMonth()]; return `<a class="cu" href="calendar.html"><b style="font-weight:500">${esc(e.title)}</b><span>${dn}${e.allDay ? '' : (n < 2 ? ' ' : ', ') + hm(d)}</span></a>`; }).join('') || '<p class="note">Nothing big in the next days.</p>';
}
setInterval(() => { for (const e of $$('[data-cd]')) e.textContent = cdText(Date.parse(e.dataset.cd) - Date.now()); }, 1000);

// ---- the three main stories
let TOP = [], globeOf = 0;
const geo = x => (x.places || []).length ? ' data-g' : '';
const why = w => w ? `<p class="why"><b>Why it matters:</b> ${esc(w)}</p>` : '';
function paintTop(j) {
  const [a, ...rest] = j.data || []; if (!a) return; const key = JSON.stringify(j.data.map(x => [x.id, x.title, x.why])); if (key === paintTop.key) return; paintTop.key = key; TOP = j.data;
  const kick = x => `<p class="kick"><b>${esc(x.topic)}</b>, ${when(x.at)}</p>`;
  $('#top').innerHTML = `<article class="lead" data-k="${esc(a.topic)}" data-at="${a.at}"${geo(a)}><div class="where" hidden><canvas></canvas></div><div class="tx">${kick(a)}<h2><a href="${storyUrl(a.id)}">${esc(a.title)}</a></h2>${why(a.why)}</div></article><div class="seconds">${rest.slice(0, 2).map(x => `<article class="second" data-k="${esc(x.topic)}" data-at="${x.at}"${geo(x)}>${kick(x)}<h3><a href="${storyUrl(x.id)}">${esc(x.title)}</a></h3>${why(x.why)}</article>`).join('')}</div>`;
  const w = $('#top .where'); if ((a.places || []).some(p => GEO[p])) { w.hidden = false; if (!globe($('canvas', w), a.places, () => $('#top .lead h2 a').click())) w.hidden = true; }
}
async function loadTop() { const j = await show('/api/top', paintTop, () => { if (!TOP.length) $('#top').innerHTML = '<p class="empty">The main stories are not loading. The latest headlines are below.</p>'; }); if (j && (j.refreshing || !j.data.length)) setTimeout(loadTop, 9000); }

// ---- the live list
let filter = 'all', items = [], next = null, pending = null, busy = false, room = 12;
const rows = $('#rows'), more = $('#more'), pill = $('#pill'), feedPath = () => '/api/feed?limit=60&f=' + filter;
const known = () => new Set(items.flatMap(i => [i.id, ...(i.more || []).map(m => m.id)]));
function paintRows(fresh) { rows.innerHTML = items.length ? daysHtml(items.slice(0, room), fresh) : '<p class="empty">No headlines here in the last days.</p>'; more.hidden = !next && items.length <= room; const t = items.slice(0, room).flatMap(i => i.tickers || []); loadQuotes(t); phoneFeed(); }
async function loadFeed() {
  const f = filter; next = null; room = 12; if (!mem.read(feedPath())) { rows.innerHTML = waitRows(6); more.hidden = true; }
  await show(feedPath(), j => { if (f !== filter) return; items = j.data; next = j.next; paintRows(); }, () => { if (f === filter) rows.innerHTML = '<p class="empty">The headlines are not loading right now. We keep trying.</p>'; });
}
// a new headline: slides in at the top; for a reader further down a small button says how many came
async function fresh() {
  const f = filter; let j; try { j = await get(feedPath()); } catch { return; } if (f !== filter) return; mem.write(feedPath(), j);
  const old = known(), add = new Set(j.data.flatMap(i => old.has(i.id) && (i.more || []).every(m => old.has(m.id)) ? [] : [i.id])); if (!add.size && items.length) return;
  const apply = () => { const last = items[items.length - 1], ids = new Set(j.data.flatMap(i => [i.id, ...(i.more || []).map(m => m.id)])), tail = items.filter(i => !ids.has(i.id) && last && i.id < j.data[j.data.length - 1].id); items = [...j.data, ...tail]; if (!tail.length) next = j.next; const was = new Map($$('.row', rows).map(r => [r.dataset.id, r.getBoundingClientRect().top])); paintRows(add); glide(was); pending = null; pill.classList.remove('show'); };
  const n = j.data.reduce((s, i) => s + [i.id, ...(i.more || []).map(m => m.id)].filter(x => !old.has(x)).length, 0);
  if (rows.getBoundingClientRect().top > -120 || !items.length) apply(); else { pending = apply; pill.innerHTML = ico('up', 18) + (n > 20 ? 'New headlines' : n + (n === 1 ? ' new headline' : ' new headlines')); pill.classList.add('show'); }
}
pill.onclick = () => { if (pending) pending(); $('#latest').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); };
addEventListener('scroll', () => { if (pending && rows.getBoundingClientRect().top > 0) pending(); }, { passive: true });
$('#filters').onclick = e => { const b = e.target.closest('.chip'); if (!b || b.dataset.f === filter) return; filter = b.dataset.f; for (const x of $$('#filters .chip')) x.setAttribute('aria-pressed', x === b); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); pending = null; pill.classList.remove('show'); loadFeed(); };
more.onclick = async () => { if (busy) return; const from = Math.min(room, items.length); room += 20; if (items.length >= room || !next) { paintRows(); return reveal(from); } busy = true; more.disabled = true; more.textContent = 'Loading'; try { const j = await get(feedPath() + '&before=' + next), have = known(); items = items.concat(j.data.filter(i => !have.has(i.id))); next = j.next; paintRows(); reveal(from); } catch { toast('Could not load more. Try again.'); } more.disabled = false; more.textContent = 'Show more headlines'; busy = false; };
// the older rows make room for a new one instead of jumping down
function glide(was) { if (calm.matches) return; for (const r of $$('.row', rows)) { const y = was.get(r.dataset.id); if (y === undefined) continue; const d = y - r.getBoundingClientRect().top; if (d && Math.abs(d) < 700) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
// the added rows follow each other in quickly, the reader's place in the list stays
function reveal(from) { if (calm.matches) return; $$('.row', rows).slice(from).forEach((r, k) => r.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(k, 8) * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); }
Live.state(up => { const l = $('#live'); l.classList.toggle('on', up); $('span', l).textContent = up ? 'Live' : 'Updating'; });
Live.on(n => { if (n && n.type === 'imbalance') return loadClose(); fresh(); });
every(fresh, 45e3); every(loadTop, 5 * 6e4); every(() => { for (const p of $$('#top [data-at]')) { const k = $('.kick', p); if (k) k.innerHTML = `<b>${esc(p.dataset.k)}</b>, ${when(p.dataset.at)}`; } }, 6e4);

// ---- the closing orders
function paintClose(j) { const r = (j.data || [])[0]; if (!r) { $('#close').hidden = true; return; } $('#close').innerHTML = `<h2 style="font-size:20px">${esc(ordersTitle(r))}</h2>${ordersHtml(r)}<p class="note">Orders waiting for the closing price, minutes before the bell.</p><a class="link" href="markets.html">What does this mean?</a>`; grow($('#close')); }
const loadClose = () => show('/api/imbalances?type=MOC&limit=1', paintClose, () => { $('#close').hidden = true; });

// ---- the phone in the red band: real headlines from the list arrive as notifications while it is on screen
const nt = $('#nt'); let ph = [], at = 0, timer = 0;
function phoneFeed() { const src = [...TOP, ...items.filter(i => i.topic !== 'US data' && !i.kind)].map(i => i.title).filter((t, k, a) => t.length < 95 && a.indexOf(t) === k).slice(0, 8); if (src.length > 2) { ph = src; if (!nt.children.length) start(); } }
const card = t => { const n = document.createElement('div'); n.className = 'n'; n.innerHTML = bolt + `<div><b>InstantNews<i style="font-style:normal;font-weight:400">now</i></b><span>${esc(t)}</span></div>`; return n; };
const place = () => [...nt.children].forEach((n, k) => { n.style.transform = `translateY(${k * 77}px)`; n.style.opacity = k > 2 ? 0 : 1; const i = $('i', n); if (i) i.textContent = k ? k + ' min' : 'now'; });
function push() { const n = card(ph[at++ % ph.length]); n.style.transform = 'translateY(-70px) scale(.94)'; n.style.opacity = 0; nt.prepend(n); while (nt.children.length > 4) nt.lastChild.remove(); void n.offsetWidth; place(); }
function start() { for (let k = 0; k < 3; k++) nt.append(card(ph[at++ % ph.length])); at = 3; place(); if (calm.matches) return; new IntersectionObserver(x => { clearInterval(timer); if (x[0].isIntersecting) timer = setInterval(() => { if (!document.hidden) push(); }, 3200); }, { threshold: .3 }).observe(nt); }
const tickClock = () => { $('#pclock').textContent = hm(new Date()); }; tickClock(); setInterval(tickClock, 1e4);

loadTop(); loadFeed(); loadClose(); show(COMING, paintComing, () => { $('#notice').hidden = true; }); every(() => show(COMING, paintComing), 5 * 6e4);
