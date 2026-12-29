// One story: the headline at once, then why it matters, where, and what came before
const id = Number(new URLSearchParams(location.search).get('id')) || 0; let S = null;
const go = (() => { try { const g = JSON.parse(sessionStorage.getItem('n:go')); return g && g.id === id ? g : null; } catch { return null; } })();
const kick = (topic, at) => { const d = new Date(at); return `<b>${esc(topic)}</b>${at ? ', ' + when(at) + (dayNo(new Date()) - dayNo(d) < 7 ? '' : ', ' + hm(d)) + ' your time' : ''}`; }; // an older one: "Dec 20, 15:30 your time"
const M = $('#main'), W = $('#where'), fresh = at => Date.now() - Date.parse(at) < 23 * 36e5; // the price of the last 24 hours belongs to a story of today only
if (go && go.tr && window.TR && go.tr !== go.title) TR.add({ [go.title]: go.tr }); // the headline came in the reader's language: nobody has to translate it again
if (go) { $('#h').textContent = go.title; $('#kick').innerHTML = kick(go.kick, go.at); W.hidden = !go.geo && !(go.kick === 'Crypto' && fresh(go.at)); M.classList.add('known'); }
// the page appears whole: until then only a grey outline, so nothing jumps while it loads
const ready = () => { M.classList.remove('load', 'known'); M.removeAttribute('aria-busy'); const w = $('#wait'); if (w) w.remove(); };
const li = (x, now, off) => { const d = new Date(x.at); return `<li${now ? ' class="now"' : ''}${off ? ' hidden' : ''}><time datetime="${x.at}">${dayNo(d) === dayNo(new Date()) ? hm(d) : shortDay(d) + `<small>${hm(d)}</small>`}</time>${now ? `<span>${esc(x.title)}</span>` : `<a href="${storyUrl(x.id)}" data-k="${esc(x.topic)}" data-at="${x.at}"${x.geo ? ' data-g' : ''}>${esc(x.title)}</a>`}</li>`; };
const fact = f => { const d = f.at && new Date(f.at); return `<div class="dl"><span>${d ? `<b style="margin-right:10px">${hm(d)}</b>` : ''}${esc(f.name)}${f.big && f.at ? ' <span class="tag">Big mover</span>' : ''}</span>${f.value ? `<b>${esc(f.value)}</b>` : f.at && f.note ? `<span style="color:var(--ink3);font-size:15px">${esc(f.note)}</span>` : '<b></b>'}${f.note && !f.at ? `<small>${/^[−+]/.test(f.note) ? `<span class="${f.note[0] === '−' ? 'down' : 'up'}">${esc(f.note)}</span> in a day` : esc(f.note)}</small>` : ''}</div>`; };
// the summary of a speech, a press conference or the Fed's minutes: the points and, beside them, what the markets did meanwhile (29 Dec, Marian: words only on X and Telegram, the graphic here)
const recap = r => {
  const pc = v => Math.abs(v) < .05 ? '0.0%' : (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1) + '%', cl = v => Math.abs(v) < .05 ? '' : v < 0 ? 'down' : 'up', [a, ...rest] = r.moves || [], next = r.next && new Date(r.next + 'T12:00:00');
  const box = a ? `<h2 class="s">Markets meanwhile</h2><p class="rn num ${cl(a.pct)}">${pc(a.pct)}</p><p>${esc(a.name)}</p>${rest.map(x => `<div class="dl"><span>${esc(x.name)}</span><b class="${cl(x.pct)}">${pc(x.pct)}</b></div>`).join('')}` : r.rate ? `<h2 class="s">Key rate now</h2><p class="rn num">${esc(r.rate)}</p>${next ? `<p>${'Next decision ' + next.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</p>` : ''}` : '';
  return `<div class="recap"><ul class="card">${(r.text || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${box ? `<div class="card">${box}</div>` : ''}</div>`;
};
function body(d) {
  if (d.recap && (d.recap.text || []).length) return recap(d.recap);
  const f = d.kind === 'economic' && (d.more || []).length ? [] : d.facts || [], t = d.text || [], h = d.heads || {};
  const txt = t.length ? (h.text ? `<h2 class="s" style="margin-top:10px">${esc(h.text)}</h2>` : '') + `<div class="lines"${h.text ? '' : ' style="font-size:18px"'}>${t.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '';
  return txt + (f.length ? (h.facts ? `<h2 class="s" style="margin-top:10px">${esc(h.facts)}</h2>` : '') + `<div>${f.map(fact).join('')}</div>` : '');
}
function draw(j) {
  const d = S = j.data; ready(); document.title = d.title + ' | InstantNews'; $('#h').textContent = d.title; $('#kick').innerHTML = kick(d.topic, d.at);
  $('#body').innerHTML = [d.note && !d.recap && !(d.facts || []).length ? `<p class="big">${esc(d.note)}.</p>` : '', body(d), d.by ? `<p class="note">According to: ${esc(d.by)}</p>` : ''].join('');
  const land = (d.places || []).some(p => GEO[p]), price = !land && d.coins && fresh(d.at); if (!land && !price || /^(economic|brief|movers)$/.test(d.kind)) W.hidden = true; else if (!W.dataset.on) { W.dataset.on = 1; W.hidden = false; W.classList.toggle('bd', !land); if (!(land ? globe($('canvas', W), d.places) : board($('canvas', W), d))) W.hidden = true; }
  paintWhy(d.why, d.follow, d.ask);
  const a = d.article, r = $('#read'); r.hidden = !(a && /^[a-z0-9-]{5,120}$/.test(a.slug)); if (!r.hidden) r.innerHTML = `<h2 class="s">Our article about it</h2><a href="${BASE}/articles/${a.slug}.html" style="padding:8px 0;font-size:18px;line-height:26px;font-weight:600;color:var(--ink);text-underline-offset:4px;text-wrap:pretty">${esc(a.title)}</a>`;
  const m = d.more || []; $('#more').innerHTML = m.length ? (d.kind === 'economic' ? `<h2 class="s">The other numbers</h2><div class="lst">${m.map(x => { const k = x.title.lastIndexOf(': '); return `<div class="dl"><span>${esc(k > 0 ? x.title.slice(0, k) : x.title)}</span><b>${esc(k > 0 ? x.title.slice(k + 2) : '')}</b>${x.note ? `<small>${esc(x.note)}</small>` : ''}</div>`; }).join('')}</div>` : '') : '';
  paintPast(d);
  if ((d.tickers || []).length) quotes(d.tickers); if (!$('#talk').children.length) seen($('.acts'), () => Talk.mount($('#talk'), 'n:' + id));
}
// newest first: the first lines, as far as one step behind this story, the older ones under a button (26 Dec, Marian missed where it all began)
let whole = false;
function paintPast(d) {
  const past = [...(d.kind === 'economic' ? [] : (d.more || []).map(x => ({ ...x, topic: d.topic }))), ...(d.past || [])], all = [...past, { ...d, now: 1 }].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const first = Math.max(6, all.findIndex(x => x.now) + 2), rest = all.length - first, some = rest > 1;
  $('#past').innerHTML = past.length ? `<h2 class="s">The story so far</h2><ul class="past" id="tl">${all.map((x, i) => li(x, x.now, some && !whole && i >= first)).join('')}</ul>${some ? `<button type="button" class="btn quiet" id="older" aria-expanded="${whole}" aria-controls="tl">${whole ? 'Show less' : `<span>Show older headlines</span><span class="num">(${rest})</span>`}</button>` : ''}` : '';
}
$('#past').onclick = e => {
  if (!e.target.closest('#older')) return; const from = $$('#tl li:not([hidden])').length; whole = !whole; paintPast(S);
  if (!whole) { $('#older').focus({ preventScroll: true }); return $('#older').scrollIntoView({ block: 'center' }); }
  const l = $$('#tl li').slice(from), a = $('a', l[0]); if (a) a.focus({ preventScroll: true });
  if (!calm.matches) l.forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(k, 8) * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
};
let asked = 0;
function paintWhy(why, follow, ask) {
  const b = $('#why'); let wait = 0; if (why) { b.hidden = false; b.innerHTML = `<h2 class="s">${S && (S.kind === 'brief' || S.kind === 'movers') ? 'In short' : 'Why it matters'}</h2><p style="font-size:17px;color:var(--ink2);text-wrap:pretty">${esc(why)}</p>`; }
  else if (ask && !asked) { asked = 1; b.hidden = false; b.innerHTML = `<h2 class="s">Why it matters</h2><div>${[96, 90, 98, 60].map(x => `<span class="sk" style="height:17px;margin-top:9px;width:${x}%"></span>`).join('')}</div>`; wait = 1; get('/api/story-why?id=' + id).then(j => { paintWhy(j.data.why, j.data.follow, false); }).catch(() => { b.hidden = true; paintFollow(follow); }); }
  else if (!ask) b.hidden = true;
  paintFollow(follow, wait);
}
function paintFollow(follow, wait) {
  $('#follow').innerHTML = wait ? `<h2 class="s">Follow this story</h2><div class="chips wrap">${[96, 124].map(x => `<span class="sk" style="width:${x}px;height:44px;border-radius:22px"></span>`).join('')}</div>` : followHtml([...((S && S.tickers) || []).map(t => '$' + t), ...(follow || [])]);
}
const priceRow = (x, r) => `<div class="quote"><span>${esc(NAMES[x] || x)}</span><span class="num">${r}</span></div>`, priceNote = '<p class="note" style="font-size:14px">Price now and change in the last day.</p>';
async function quotes(t) { let q = {}; if ($('#price').hidden) { $('#price').hidden = false; $('#price').innerHTML = t.map(x => priceRow(x, '<span class="sk" style="width:96px;height:18px"></span>')).join('') + priceNote; } const c = t.filter(x => COINS.has(x)), s = t.filter(x => !COINS.has(x)); if (s.length) try { q = await quotesOf(s); } catch {} if (c.length) try { for (const x of (await get('/api/markets')).data.coins) if (c.includes(x.sym)) q[x.sym] = { price: x.price, pct: x.change24h }; } catch {} const l = t.filter(x => q[x]); $('#price').hidden = !l.length; if (l.length) $('#price').innerHTML = l.map(x => priceRow(x, `${usd(q[x].price)} <span class="${dir(q[x].pct)}">${chg(q[x].pct)}</span>`)).join('') + priceNote; }
$('#share').onclick = () => S && share(id, S.title); $('#copy').onclick = async () => toast(await copy(SHARE + id) ? 'Link copied.' : 'Could not copy the link.');
$('#alert').onclick = () => { const t = (S && S.tickers) || [], f = [...t.map(x => '$' + x), ...((S && S.follow) || [])].map(x => Picks.parse(x)).filter(Boolean); for (const x of f.slice(0, 3)) Picks.add(x); location.href = BASE + '/watchlist.html#tell'; };
$('.back').onclick = e => { if (go && history.length > 1 && document.referrer.startsWith(location.origin)) { e.preventDefault(); history.back(); } };
(id ? show('/api/story?id=' + id, draw, fail) : Promise.resolve(fail()));
function fail(e) { ready(); W.hidden = true; $('#h').textContent = go ? go.title : e && e.status === 404 || !id ? 'This headline is not here any more' : 'The story is not loading'; $('#body').innerHTML = `<p class="big">${e && e.status === 404 || !id ? 'It may have been removed. The latest news is on the front page.' : 'Check the connection and open it again.'}</p>`; $('#why').hidden = true; }
