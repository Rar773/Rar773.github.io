// Home: what matters today, the live list, the phone
if (location.hash === '#faq') location.replace(BASE + '/about.html'); // the questions lived here before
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
    box.removeAttribute('aria-label'); box.innerHTML = ico('clock', 24) + `<span><strong>${early && rel ? 'US stocks close early ' + day.toLowerCase() : shut && rel ? 'US stocks are closed ' + day.toLowerCase() : rel ? esc(n.title) + ' ' + day.toLowerCase() : 'Next big one: ' + esc(n.title)}</strong><span>${early && rel ? `The bell rings at ${hm(d)} your time.` : shut ? esc(n.text) : rel ? `At ${hm(d)} your time, in <span class="num" data-cd="${n.at}">${cdText(d - t)}</span>.` : `${day}${n.allDay ? '' : ' at ' + hm(d) + ' your time'}.`}</span></span>` + ico('right', 20);
  } else box.hidden = true;
  $('#coming').innerHTML = ahead.filter(e => e.kind !== 'earnings' || e.big).slice(0, 5).map(e => { const d = new Date(e.allDay ? e.day + 'T12:00:00' : e.at), n = dayNo(d) - dayNo(new Date()), dn = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : WD[d.getDay()] + ', ' + MO[d.getMonth()] + ' ' + d.getDate(); return `<a class="cu" href="${BASE}/calendar.html"><b style="font-weight:500">${esc(e.title)}</b><span>${dn}${e.allDay ? '' : (n < 2 ? ' ' : ', ') + hm(d)}</span></a>`; }).join('') || '<p class="note">Nothing big in the next days.</p>';
}
setInterval(() => { for (const e of $$('[data-cd]')) e.textContent = cdText(Date.parse(e.dataset.cd) - Date.now()); }, 1000);

// ---- the three main stories
let TOP = [], globeOf = 0;
const geo = x => (x.places || []).length ? ' data-g' : '';
const why = w => w ? `<p class="why"><b>Why it matters:</b> ${esc(w)}</p>` : '';
function paintTop(j) {
  const [a, ...rest] = j.data || []; if (!a) return; const key = JSON.stringify(j.data.map(x => [x.id, x.title, x.why])); if (key === paintTop.key) return; paintTop.key = key; TOP = j.data;
  const kick = x => `<p class="kick"><b>${esc(x.topic)}</b>, ${when(x.at)}</p>`;
  const tg = $('#top .tgn'); $('#top').innerHTML = `<article class="lead" data-k="${esc(a.topic)}" data-at="${a.at}"${geo(a)}><div class="where"><canvas></canvas></div><div class="tx">${kick(a)}<h2><a href="${storyUrl(a.id)}">${esc(a.title)}</a></h2>${why(a.why)}</div></article><div class="seconds">${rest.slice(0, 2).map(x => `<article class="second" data-k="${esc(x.topic)}" data-at="${x.at}"${geo(x)}>${kick(x)}<h3><a href="${storyUrl(x.id)}">${esc(x.title)}</a></h3>${why(x.why)}</article>`).join('')}</div>`; if (tg) $('#top').append(tg); // the row to our channel stays, below the big story on a phone
  // always a picture: the globe when a country is in the story, otherwise the board of lights (the price for crypto, a sign for the rest)
  const w = $('#top .where'), cv = $('canvas', w), tap = () => $('#top .lead h2 a').click(); if (!((a.places || []).some(p => GEO[p]) && globe(cv, a.places, tap))) { w.classList.add('bd'); if (!board(cv, a, tap)) w.hidden = true; }
}
async function loadTop() { const j = await show('/api/top', paintTop, () => { if (!TOP.length) $('#top').innerHTML = '<p class="empty">The main stories are not loading. The latest headlines are below.</p>'; }); if (j && (j.refreshing || !j.data.length)) setTimeout(loadTop, 9000); }

// ---- the live list
const list = feedList({ path: f => '/api/feed?limit=60&f=' + f, onPaint: () => phoneFeed(), onOrders: () => loadClose() }), items = () => list.items();
every(loadTop, 5 * 6e4); every(() => { for (const p of $$('#top [data-at]')) { const k = $('.kick', p); if (k) k.innerHTML = `<b>${esc(p.dataset.k)}</b>, ${when(p.dataset.at)}`; } }, 6e4);

// ---- the closing orders
function paintClose(j) { const r = (j.data || [])[0]; if (!r) { $('#close').hidden = true; return; } $('#close').innerHTML = `<h2 style="font-size:20px">${esc(ordersTitle(r))}</h2>${ordersHtml(r)}<p class="note">Orders waiting for the closing price, minutes before the bell.</p><a class="link" href="${BASE}/moo-moc.html">What does this mean?</a>`; grow($('#close')); }
const loadClose = () => show('/api/imbalances?type=MOC&limit=1', paintClose, () => { $('#close').hidden = true; });

// ---- the phone in the red band: real headlines from the list arrive as notifications while it is on screen
const nt = $('#nt'); let ph = [], at = 0, timer = 0;
function phoneFeed() { const src = [...TOP, ...items().filter(i => i.topic !== 'US data' && !i.kind)].map(i => i.title).filter((t, k, a) => t.length < 95 && a.indexOf(t) === k).slice(0, 8); if (src.length > 2) { ph = src; if (!nt.children.length) start(); } }
const card = t => { const n = document.createElement('div'); n.className = 'n'; n.innerHTML = bolt + `<div><b>InstantNews<i style="font-style:normal;font-weight:400">now</i></b><span>${esc(t)}</span></div>`; return n; };
const place = () => [...nt.children].forEach((n, k) => { n.style.transform = `translateY(${k * 77}px)`; n.style.opacity = k > 2 ? 0 : 1; const i = $('i', n); if (i) i.textContent = k ? k + ' min' : 'now'; });
function push() { const n = card(ph[at++ % ph.length]); n.style.transform = 'translateY(-70px) scale(.94)'; n.style.opacity = 0; nt.prepend(n); while (nt.children.length > 4) nt.lastChild.remove(); void n.offsetWidth; place(); }
function start() { for (let k = 0; k < 3; k++) nt.append(card(ph[at++ % ph.length])); at = 3; place(); if (calm.matches) return; new IntersectionObserver(x => { clearInterval(timer); if (x[0].isIntersecting) timer = setInterval(() => { if (!document.hidden) push(); }, 3200); }, { threshold: .3 }).observe(nt); }
const tickClock = () => { $('#pclock').textContent = hm(new Date()).replace(/ [AP]M$/, ''); }; tickClock(); setInterval(tickClock, 1e4);

// ---- three longer stories with pictures
show('/api/articles?limit=3', j => { const l = j.data || []; $('#reads').hidden = l.length < 3; $('#readlist').innerHTML = l.map(a => picHtml(a)).join(''); });

loadTop(); list.load(); loadClose(); show(COMING, paintComing, () => { $('#notice').hidden = true; }); every(() => show(COMING, paintComing), 5 * 6e4);
