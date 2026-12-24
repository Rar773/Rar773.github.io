// My list: what the reader follows, how to be told, and the latest about it
const IDEAS = ['$NVDA', '$TSLA', '$BTC', '$ETH', '$AAPL', 'fed', 'data', 'oil', 'tariffs', '$SPCX', '$ANT', 'crypto', 'China', 'Iran', 'earnings'];
const picks = $('#picks'), ideas = $('#ideas'), inp = $('#add input'); let QT = {};
function paint() {
  const l = Picks.get(); picks.innerHTML = l.map(x => { const t = x[0] === '$' ? x.slice(1) : '', c = COINS.has(t) && MKT ? (MKT.coins || []).find(y => y.sym === t) : null, p = c ? c.change24h : QT[t] && QT[t].pct; return `<span class="pick"><span>${esc(Picks.label(x))}${p != null ? `<em>${chg(p)}</em>` : ''}</span><button type="button" data-x="${esc(x)}" aria-label="Remove ${esc(Picks.label(x))}">${ico('x', 17)}</button></span>`; }).join(''); picks.hidden = !l.length; $('#none').hidden = !!l.length;
  ideas.innerHTML = IDEAS.filter(x => !Picks.has(x)).slice(0, 7).map(x => `<button type="button" class="chip" data-add="${esc(x)}">${ico('plus', 17)}${esc(Picks.label(x))}</button>`).join('');
  $('#send').disabled = !l.length; $('#sendnote').textContent = l.length ? `Private messages from our bot about ${l.length === 1 ? 'your pick' : 'your ' + l.length + ' picks'}. In Telegram, just press Start.` : 'Pick something first, then one tap opens our Telegram bot.';
}
async function quotes() { const t = Picks.get().filter(x => x[0] === '$').map(x => x.slice(1)).filter(x => !COINS.has(x)); if (!t.length) return; try { QT = (await get('/api/quotes?t=' + t.join(','))).data || {}; paint(); } catch {} }
let run = 0;
async function news() {
  const l = Picks.get(), my = ++run, box = $('#news'); if (!l.length) { box.innerHTML = '<p class="empty">Your headlines will be here as soon as you follow something.</p>'; return; } if (!$('.row[data-id]', box)) box.innerHTML = waitRows(4);
  try { const j = await get('/api/feed?limit=60&terms=' + encodeURIComponent(l.join('|'))); if (my !== run) return; const old = new Set($$('.row[data-id]', box).map(r => Number(r.dataset.id))), fresh = new Set(old.size ? j.data.map(i => i.id).filter(x => !old.has(x)) : []); box.innerHTML = j.data.length ? j.data.slice(0, 25).map(i => rowHtml(i, opened.has(i.id), fresh.has(i.id), shortDay)).join('') : '<p class="empty">Nothing about your picks in the last ten days. We will show it here when it comes.</p>'; loadQuotes(j.data.slice(0, 25).flatMap(i => i.tickers || [])); } catch { if (my === run && !$('.row[data-id]', box)) box.innerHTML = '<p class="empty">The headlines are not loading. Try again in a moment.</p>'; }
}
const changed = () => { paint(); quotes(); news(); };
document.addEventListener('picks', changed); onMarkets(paint);
picks.onclick = e => { const b = e.target.closest('[data-x]'); if (b) Picks.drop(b.dataset.x); }; ideas.onclick = e => { const b = e.target.closest('[data-add]'); if (b) Picks.add(b.dataset.add); };
$('#add').onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); if (!v) return; const p = Picks.parse(v); if (!p) return toast('Type a ticker, a company or a word, for example Tesla.'); if (Picks.has(p)) toast(Picks.label(p) + ' is already on your list.'); else if (Picks.add(p)) toast(Picks.label(p) + ' is on your list.'); inp.value = ''; };
$('#send').onclick = e => toTelegram(Picks.get(), e.currentTarget);
// this phone or computer
const sw = $('#push'), st = $('#pushnote'), sp = $('#pushpicks'); let syncT = 0;
const syncSoon = () => { clearTimeout(syncT); syncT = setTimeout(syncPush, 1200); };
sp.onchange = () => { store.set('in_push_picks', sp.checked); syncSoon(); toast(sp.checked ? (Picks.get().length ? 'You will also get your picks here.' : 'Pick something above and it will reach you here.') : 'Only big news from now on.'); };
document.addEventListener('picks', () => { if (store.get('in_push_picks', false)) syncSoon(); });
async function paintPush() { const s = await pushState().catch(() => 'no'); sw.checked = s === 'on'; sw.disabled = false; sp.checked = !!store.get('in_push_picks', false); $('#pickbox').classList.toggle('open', s === 'on'); st.textContent = s === 'denied' ? 'Notifications are blocked. Allow them for this website in the browser settings.' : s === 'no' ? (isIOS ? 'On an iPhone, add InstantNews to the home screen first. Tap to see how.' : 'This browser cannot show notifications. Telegram works everywhere.') : 'Big news, at most a few times a day'; }
sw.onchange = async () => {
  const on = sw.checked; if (!pushOk()) { sw.checked = false; if (isIOS) sheet(`<h2 class="s">Alerts on an iPhone</h2><ul class="lines"><li>1. In Safari, tap Share ${''}at the bottom.</li><li>2. Tap “Add to Home Screen”.</li><li>3. Open InstantNews from the home screen and switch this on.</li></ul><p class="note">Apple allows notifications only for websites on the home screen.</p><button type="button" class="btn" data-close>Got it</button>`, 'Alerts on an iPhone'); else toast('This browser cannot show notifications.'); return; }
  sw.disabled = true; try { const s = await setPush(on); toast(s === 'on' ? 'Big news will reach you here.' : s === 'denied' ? 'Notifications are blocked in the browser settings.' : 'Notifications are off.'); } catch { toast('That did not work. Try again in a moment.'); } paintPush();
};
const add = new URLSearchParams(location.search).get('add'); if (add) { const p = Picks.parse(add.length < 6 ? '$' + add.replace(/^\$/, '') : add); if (p && !Picks.has(p) && Picks.add(p)) toast(Picks.label(p) + ' is on your list.'); history.replaceState(null, '', location.pathname + location.hash); }
changed(); paintPush(); every(news, 6e4); every(quotes, 6e4); Live.on(() => news());
