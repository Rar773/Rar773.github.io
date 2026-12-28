// X's pixel, asked for first (28 Dec 2026, Marian: "Ano"). n.js loads this file only for readers who come from an ad of ours on X, and on the privacy page.
// Nothing of X is loaded before a yes; no and no answer = nothing is ever sent. The answer stays in this browser for 180 days and can be taken back on the
// privacy page. LESS = X's own "restricted data use": without it its program also looks through the fields of forms for e-mails, phone numbers and names and reads
// the texts of the page; with it X may use what it gets only to count for us. With a yes X sees the pages of this visit (the tab in which the reader came from the ad), and whether a button to Telegram or to a store is pressed.
(() => {
  const K = 'in_xad', HALF = 180 * 864e5, PIXEL = 'rol0z', LEAD = 'tw-rol0z-rol10', LESS = { restricted_data_use: 'restrict_optimization' }, ad = (() => { try { return !!sessionStorage.getItem('n:xad'); } catch { return false; } })();
  const said = () => { const a = store.get(K, null); return a && Date.now() - a.t < HALF ? a.v : null; }, say = v => store.set(K, { v, t: Date.now() });
  function load() {
    if (!ad || window.twq || !COUNT || location.hostname !== 'instantnews24.net' || navigator.webdriver) return;
    const q = window.twq = function () { q.exe ? q.exe.apply(q, arguments) : q.queue.push(arguments); }; q.version = '1.1'; q.queue = [];
    const s = document.createElement('script'); s.async = true; s.src = 'https://static.ads-twitter.com/uwt.js'; document.head.append(s); q('config', PIXEL, LESS);
    const sent = new Set();
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href*="//t.me/"],[data-store]'), k = a && (a.dataset.store || 'telegram'); if (!a || sent.has(k) || said() !== 1) return; sent.add(k); q('event', LEAD, { ...LESS, conversion_id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }); }, true);
  }
  function ask() {
    const d = document.createElement('section'); d.className = 'xask'; d.setAttribute('aria-labelledby', 'xask');
    d.innerHTML = `<h2 id="xask">You came from our ad on X</h2><p>May X see which page you open and whether you press a Telegram or store button? It tells us if the ad works. If you say no, nothing is sent.</p><div class="two"><button type="button" class="btn quiet" data-x="0">No, thanks</button><button type="button" class="btn quiet" data-x="1">Yes, allow</button></div><a class="link sm2" href="${BASE}/privacy.html#x-ad">What X gets</a>`;
    document.body.append(d); requestAnimationFrame(() => d.classList.add('in'));
    d.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; say(Number(b.dataset.x)); d.remove(); if (b.dataset.x === '1') load(); });
  }
  const box = $('#x-ad-now'), v = said();
  if (v === 1) load(); else if (v === null && ad && !box && !/\/extension(?:\.html)?$/.test(location.pathname)) setTimeout(ask, 1800); // not on the page of the extension: a reader from its ad is there for one button, and we count that press ourselves
  // the privacy page: what holds now, and the way back
  if (box) { const draw = () => { const yes = said() === 1; box.innerHTML = `<p><b>${yes ? 'You said yes: X may learn about your visit.' : 'Right now X learns nothing about your visit.'}</b></p>${yes ? '<button type="button" class="btn quiet" style="align-self:flex-start">Take back my yes</button>' : ''}`; const b = $('button', box); if (b) b.onclick = () => { say(0); for (const c of ['_twpid', '_twclid', '_twsid']) document.cookie = c + '=;Max-Age=0;path=/;domain=.instantnews24.net'; if (window.twq) location.reload(); else draw(); }; }; draw(); }
})();
