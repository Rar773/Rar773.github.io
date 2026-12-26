// The widget for other websites: choose, see it, copy the code
const pick = { wt: 'news', ws: 'list', wl: 'auto', wn: '8' }, code = $('#code'), prev = $('#prev'), about = $('#wa'), tongue = $('#wg'), LABEL = { news: 'Live market news', alerts: 'Big market news', calendar: 'US economic calendar' };
const topics = () => pick.wt === 'calendar' ? [] : about.value.split(/[,;]+/).map(x => Picks.parse(x)).filter(Boolean).slice(0, 8);
function draw() {
  const bar = pick.ws === 'bar', on = topics(), l = LABEL[pick.wt], q = look => `/widget.html?type=${pick.wt}&theme=${look}${bar ? '&shape=bar' : ''}&limit=${pick.wn}${on.length ? '&about=' + encodeURIComponent(on.join('|')) : ''}&lang=${tongue.value}`;
  $('#wab').hidden = pick.wt === 'calendar'; $('#wnb').hidden = bar;
  code.value = `<iframe src="${SITE}${q(pick.wl)}" width="100%" height="${bar ? 52 : 440}" style="border:0;border-radius:${bar ? 10 : 14}px${bar ? '' : ';max-width:480px'}" title="${l} by InstantNews" loading="lazy"></iframe>\n<p style="font-size:12px;margin:4px 0 0"><a href="${SITE}/">${l} by InstantNews</a></p>`;
  prev.classList.toggle('bar', bar); const src = BASE + q(pick.wl === 'auto' ? theme() : pick.wl).replace('&lang=auto', '&lang=' + langNow); if (prev.getAttribute('src') !== src) prev.src = src;
}
for (const id in pick) $('#' + id).onclick = e => { const b = e.target.closest('button'); if (!b) return; pick[id] = b.dataset.t; for (const x of $$(`#${id} button`)) x.setAttribute('aria-pressed', x === b); draw(); };
let typing = 0; about.oninput = () => { clearTimeout(typing); typing = setTimeout(draw, 500); }; tongue.onchange = draw;
document.addEventListener('theme', () => { if (pick.wl === 'auto') draw(); }); $('#copy').onclick = async () => toast(await copy(code.value) ? 'Code copied.' : 'Could not copy. Mark the code and copy it by hand.'); code.onfocus = () => code.select(); draw();
