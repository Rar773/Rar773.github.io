// Stocks and coins in the news: prices, buttons to follow them, and a field to find one
const all = $$('.tkr'), find = $('#find input'), none = $('#nofind');
const paintP = Q => { for (const r of all) { const q = Q[r.dataset.t]; if (q && q.price) $('.num', r).innerHTML = `${usd(q.price)}<small class="${dir(q.pct)}">${chg(q.pct)}</small>`; } };
async function quotes() { const t = all.map(r => r.dataset.t).filter(x => !COINS.has(x)); for (let i = 0; i < t.length; i += 20) try { paintP(await quotesOf(t.slice(i, i + 20))); } catch {} }
onMarkets(m => paintP(Object.fromEntries((m.coins || []).map(c => [c.sym, { price: c.price, pct: c.change24h }])))); loadMarkets(); quotes(); every(quotes, 6e4); every(loadMarkets, 6e4);
const mark = () => { for (const r of all) { const s = '$' + r.dataset.t, on = Picks.has(s), b = $('.ib', r); b.setAttribute('aria-pressed', on); b.innerHTML = ico(on ? 'check' : 'plus', 20); } }; mark(); document.addEventListener('picks', mark);
$('#all').onclick = e => { const b = e.target.closest('.ib'); if (!b) return; const s = '$' + b.closest('.tkr').dataset.t, on = !Picks.has(s); if (on ? !Picks.add(s) : (Picks.drop(s), false)) return; toast(on ? Picks.label(s) + ' is on your list.' : Picks.label(s) + ' is off your list.'); };
const hits = () => all.filter(r => !r.hidden);
find.addEventListener('input', () => { const q = find.value.trim().toLowerCase(); for (const r of all) r.hidden = !!q && !(r.dataset.t.toLowerCase().startsWith(q) || r.dataset.n.toLowerCase().includes(q)); none.hidden = !!hits().length; none.innerHTML = `Nothing about “${esc(find.value.trim())}” here yet. <a href="${BASE}/news.html?q=${encodeURIComponent(find.value.trim())}">Search all headlines</a>`; });
$('#find').onsubmit = e => { e.preventDefault(); const h = hits(); if (h.length) location.href = $('a', h[0]).href; else location.href = BASE + '/news.html?q=' + encodeURIComponent(find.value.trim()); };
