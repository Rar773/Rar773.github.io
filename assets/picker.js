/* Alerts picker (10 Dec): tap topics / tickers, add your own, one click sends everything to our Telegram bot.
   Markup: a container [data-picker] with .pk-chip[data-term] buttons, form.pk-add with an input, .pk-count, button.pk-go, .pk-msg.
   The choice is stored by the bot for 14 days and opened with t.me/InstantNewsLiveBot?start=fs_<code>. */
(function () {
  const API = 'https://bot-production-77f512be.up.railway.app/api/follow-preset';
  const TOPICS = ['alerts', 'data', 'fed', 'moves', 'earnings', 'brief', 'movers', 'oil', 'energy', 'crypto', 'geopolitics'];
  const NAMES = ['nvidia', 'apple', 'tesla', 'microsoft', 'amazon', 'google', 'alphabet', 'netflix', 'intel', 'broadcom', 'oracle', 'palantir', 'coinbase', 'bitcoin', 'ethereum', 'solana', 'boeing', 'disney', 'walmart', 'exxon', 'anthropic', 'citigroup', 'coreweave'];
  function init(box) {
    const go = box.querySelector('.pk-go'), count = box.querySelector('.pk-count'), msg = box.querySelector('.pk-msg'), form = box.querySelector('.pk-add');
    const extra = box.querySelector('.pk-extra') || box.querySelector('.pk-chips:last-of-type');
    const chips = () => [...box.querySelectorAll('.pk-chip')];
    const chosen = () => [...new Set(chips().filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.term))];
    const say = (t, ok) => { msg.textContent = t; msg.className = 'pk-msg xmsg ' + (ok ? 'ok' : 'err'); };
    function update() {
      const n = chosen().length;
      count.textContent = n ? n + (n === 1 ? ' alert selected' : ' alerts selected') + (n > 25 ? ' — max 25' : '') : 'Nothing selected yet';
      go.disabled = !n || n > 25;
      box.classList.toggle('pk-has', n > 0);
    }
    box.addEventListener('click', e => {
      const c = e.target.closest('.pk-chip'); if (!c) return;
      e.preventDefault();
      const on = c.getAttribute('aria-pressed') !== 'true';
      chips().filter(x => x.dataset.term === c.dataset.term).forEach(x => x.setAttribute('aria-pressed', on ? 'true' : 'false'));
      update();
    });
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      const inp = form.querySelector('input'); const v = inp.value.trim().replace(/\s+/g, ' ');
      if (!v) return;
      if (!/^\$?[A-Za-z0-9][A-Za-z0-9 .&'-]{0,38}$/.test(v)) return say('Use letters and numbers only, e.g. COIN or interest rates.', false);
      const low = v.toLowerCase().replace(/^\$/, '');
      let term, label;
      if (TOPICS.includes(low) || NAMES.includes(low)) { term = low; label = v; }
      else if (/^\$?[A-Za-z]{1,5}$/.test(v)) { term = '$' + low.toUpperCase(); label = term; }
      else { term = low; label = '“' + low + '”'; }
      let c = chips().find(x => x.dataset.term.toLowerCase() === term.toLowerCase());
      if (!c) { c = document.createElement('button'); c.type = 'button'; c.className = 'pk-chip'; c.dataset.term = term; c.textContent = label; extra.append(c); }
      chips().filter(x => x.dataset.term === c.dataset.term).forEach(x => x.setAttribute('aria-pressed', 'true'));
      inp.value = ''; msg.textContent = ''; update();
    });
    go.addEventListener('click', async () => {
      go.disabled = true; say('Opening Telegram…', true);
      try {
        const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ terms: chosen() }) });
        const j = await r.json();
        if (!j.success) throw new Error(j.error || 'error');
        msg.innerHTML = 'If Telegram did not open, <a href="' + j.url + '" target="_blank" rel="noopener">tap here</a>, then press <b>Start</b>.';
        msg.className = 'pk-msg xmsg ok';
        location.href = j.url;
      } catch (e) {
        say((e && e.message && e.message !== 'error' && e.message.length < 120 ? e.message : 'Could not reach our server') + ' — please try again in a minute.', false);
      } finally { update(); }
    });
    update();
  }
  const start = () => document.querySelectorAll('[data-picker]').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
