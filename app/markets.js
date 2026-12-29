// Markets in plain words
const word = v => { const a = Math.abs(v); return a < .1 ? 'almost unchanged' : `${v > 0 ? 'up' : 'down'}${a < .5 ? ' a little' : a >= 2 ? ' a lot' : ''}`; };
const PR = [['NQ', 'Nasdaq 100 futures'], ['S&P', 'S&P 500 futures'], ['BTC', 'Bitcoin'], ['ETH', 'Ether'], ['SOL', 'Solana'], ['XRP', 'XRP'], ['BNB', 'BNB'], ['DOGE', 'Dogecoin']];
onMarkets(m => {
  const ix = (m.indices || []), nq = ix.find(x => x.sym === 'NQ'), sp = ix.find(x => x.sym === 'S&P'), btc = (m.coins || []).find(x => x.sym === 'BTC'), f = m.fearGreed, s = [];
  if (nq && sp) { const a = word(nq.change24h), b = word(sp.change24h); s.push(a === b ? `US stock futures are <b>${a}</b>.` : `Nasdaq futures are <b>${a}</b>, S&amp;P 500 futures <b>${b}</b>.`); }
  if (btc) s.push(`Bitcoin is <b>${word(btc.change24h)}</b> in a day, at ${usd(btc.price)}.`); if (f) s.push(`Crypto investors are <b>${MOOD(f.value).toLowerCase()}</b>.`); $('#sum').innerHTML = s.join(' ');
  $('#prices').innerHTML = PR.map(([k, n]) => { const x = ix.find(y => y.sym === k) || (m.coins || []).find(y => y.sym === k); return x ? `<div class="pr"><span>${esc(n)}</span><b data-px="${k}">${k === 'NQ' || k === 'S&P' ? Math.round(x.price).toLocaleString('en-US') : usd(x.price)}</b><em class="${dir(x.change24h)}">${chg(x.change24h)}</em></div>` : ''; }).join('');
  if (f) { const b = $('#fear'), i = $('.fear i', b), w = () => $('.fear', b).clientWidth, y = f.yesterday; $('#fh').textContent = 'Crypto investors are ' + MOOD(f.value).toLowerCase(); $('#fl').textContent = `${f.value} today${y != null ? `, ${y} yesterday` : ''}`; b.hidden = false; const put = v => i.style.setProperty('--x', w() * v / 100 + 'px'); if (!i.dataset.on) { i.dataset.on = 1; put(y != null ? y : 50); seen(b, () => setTimeout(() => put(f.value), 350)); addEventListener('resize', () => put(f.value)); } else put(f.value); }
});
let type = 'MOC';
function orders(j) {
  const r = (j.data || [])[0], c = $('#orders'); if (!r) { c.hidden = true; return; } c.hidden = false; $('#oh').textContent = ordersTitle(r); $('#ob').innerHTML = ordersHtml(r); $('#on').textContent = r.type === 'MOO' ? 'Orders for the opening price, shown right at the bell.' : 'Orders waiting for the closing price, minutes before the bell.'; grow($('#ob'));
  const h = (j.data || []).slice(0, 5).reverse(); $('#hist').innerHTML = h.length > 2 ? `<h3 style="font-size:16px;font-weight:600">S&amp;P 500, the last ${h.length} ${r.type === 'MOO' ? 'opens' : 'closes'}</h3>${h.map(x => { const v = Number(x.sp500), hi = Math.max(...h.map(y => Math.abs(Number(y.sp500))), 1), d = new Date(nyDay(x.created_at) + 'T12:00:00'); return `<div class="bar" style="grid-template-columns:44px minmax(0,1fr) 72px"><span style="color:var(--ink3)">${WD[d.getDay()]}</span><span class="trk" style="--z:-9px"><i style="left:0;width:${Math.max(1.5, 100 * Math.abs(v) / hi)}%;transform-origin:left;background:var(--${dir(v)})"></i></span><b class="${dir(v)}">${v < 0 ? '−' : '+'}$${Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toFixed(1) + 'B' : Math.abs(v) + 'M'}</b></div>`; }).join('')}` : '';
}
const load = () => show(`/api/imbalances?type=${type}&limit=5`, orders, () => { $('#orders').hidden = true; });
$('#seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; type = b.dataset.t; for (const x of $$('#seg button')) x.setAttribute('aria-pressed', x === b); load(); };
load(); Live.on(n => { if (n && n.type === 'imbalance') load(); });
show('/api/coming', j => { const e = (j.data || []).find(x => /-fed$/.test(x.id) && Date.parse(x.at) > Date.now()); if (e) $('#fedline').textContent = 'Next decision ' + new Date(e.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); });
