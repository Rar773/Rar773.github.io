// The page about alerts: topics and tickers to pick (the same list as on My list), then one tap sends them to our Telegram bot
const OFFER = ['alerts', 'data', 'fed', 'earnings', 'moves', 'brief', 'movers', 'imbalance', 'oil', 'crypto', 'geopolitics', '$NVDA', '$TSLA', '$AAPL', '$MSFT', '$AMZN', '$META', '$GOOGL', '$AMD', '$PLTR', '$BTC', '$ETH', '$SOL'], T = $('#topics'), send = $('#send');
const paint = () => { const mine = Picks.get(); T.innerHTML = [...OFFER, ...mine.filter(x => !OFFER.includes(x))].map(x => { const on = Picks.has(x); return `<button type="button" class="chip" data-v="${esc(x)}" aria-pressed="${on}">${ico(on ? 'check' : 'plus', 17)}${esc(Picks.label(x))}</button>`; }).join(''); send.disabled = !mine.length; };
T.onclick = e => { const b = e.target.closest('[data-v]'); if (b) Picks.has(b.dataset.v) ? Picks.drop(b.dataset.v) : Picks.add(b.dataset.v); };
document.addEventListener('picks', paint); send.onclick = () => toTelegram(Picks.get(), send); paint();
