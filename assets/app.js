// InstantNews — shared helpers for every page
const API = 'https://bot-production-77f512be.up.railway.app';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Escape text from the API before it goes into HTML (headlines come from outside sources)
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function timeAgo(iso) {
  const d = new Date(iso), min = Math.floor((Date.now() - d) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return min + 'm ago';
  const h = Math.floor(min / 60);
  if (h < 24) return h + 'h ago';
  return MONTHS[d.getMonth()] + ' ' + d.getDate();
}

function timeFull(iso) {
  const d = new Date(iso);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' · ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
}

// New York time, how traders read the calendar
function timeET(iso) {
  return new Date(iso).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }) + ' ET';
}
function dayET(iso) {
  return new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' });
}

async function api(path) {
  const r = await fetch(API + path, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (!j.success) throw new Error(j.error || 'API error');
  return j.data;
}

// 24 Dec: new headlines are pushed to open pages the moment they go out (server-sent events). While that connection is up, the old
// "ask every 20-30 seconds" runs only as a slow safety check. A tab in the background asks for nothing and catches up when shown again.
const Live = (() => {
  const subs = new Set(); let es = null, up = false, sleep = 0, wait = 0;
  const fire = n => { clearTimeout(wait); wait = setTimeout(() => subs.forEach(f => { try { f(n); } catch {} }), 200); };
  function open() {
    if (es || !('EventSource' in window)) return;
    es = new EventSource(API + '/api/stream');
    es.onopen = () => { up = true; };
    es.onerror = () => { up = false; if (es && es.readyState === 2) { es = null; setTimeout(() => { if (!document.hidden && subs.size) open(); }, 15000); } };
    for (const type of ['news', 'imbalance']) es.addEventListener(type, e => { let n = {}; try { n = JSON.parse(e.data); } catch {} if (type === 'imbalance') n.kind = 'imbalance'; fire(n); });
  }
  document.addEventListener('visibilitychange', () => {
    clearTimeout(sleep);
    if (document.hidden) sleep = setTimeout(() => { if (es) es.close(); es = null; up = false; }, 120000);
    else if (subs.size) { open(); fire(null); }
  });
  return { on(f) { subs.add(f); open(); }, get up() { return up; } };
})();
// like setInterval, but silent in a hidden tab; `slow` is the pace while the push connection is up
function every(fn, ms, slow) {
  let last = Date.now();
  setInterval(() => { if (document.hidden || Date.now() - last < (slow && Live.up ? slow : ms) - 60) return; last = Date.now(); fn(); }, Math.min(ms, 5000));
}

const CATEGORY = { markets: 'Markets', fed: 'Central Banks', geopolitics: 'Geopolitics', energy: 'Energy', crypto: 'Crypto', other: 'News' };
const catLabel = c => CATEGORY[c] || 'News';

// Live indicator + news count for today (shown in the nav on every page)
async function loadStatus() {
  const el = document.getElementById('live-status');
  if (!el) return;
  try {
    const s = await api('/api/stats');
    el.classList.toggle('offline', !s.online);
    el.querySelector('.live-text').textContent = s.online ? s.today + ' news today' : 'Reconnecting';
    document.querySelectorAll('[data-stat]').forEach(n => {
      const v = s[n.dataset.stat];
      if (v !== null && v !== undefined) n.textContent = v;
    });
  } catch { el.classList.add('offline'); el.querySelector('.live-text').textContent = 'Offline'; }
}

// Cookie-free page counter: sends the page path and, when you come from another website, that website's domain (e.g. google.com) — nothing about you
function countView() {
  try {
    const p = location.pathname.replace(/\.html$/, '') || '/', utm = (new URLSearchParams(location.search).get('utm_source') || '').slice(0, 40);
    let from = utm ? (utm.includes('.') ? utm : utm + '.utm') : '';
    if (!from && document.referrer) { const h = new URL(document.referrer).hostname; if (h !== location.hostname) from = h; }
    const url = API + '/api/hit?p=' + encodeURIComponent(p) + (from ? '&r=' + encodeURIComponent(from) : '');
    if (navigator.sendBeacon) navigator.sendBeacon(url);
    else fetch(url, { method: 'POST', keepalive: true });
  } catch {}
}

function setupMenu() {
  const menu = document.getElementById('mobileMenu');
  if (!menu) return;
  const open = () => { menu.classList.add('open'); document.body.style.overflow = 'hidden'; };
  const close = () => { menu.classList.remove('open'); document.body.style.overflow = ''; };
  document.querySelectorAll('[data-menu-open]').forEach(b => b.addEventListener('click', open));
  menu.querySelectorAll('a, [data-menu-close]').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}


// Market bar under the nav: crypto prices, total market cap, BTC dominance, Fear & Greed (data: CoinGecko, alternative.me)
const fgClass = v => 'fg-' + (v < 25 ? 0 : v < 45 ? 1 : v < 56 ? 2 : v < 76 ? 3 : 4);
const usd = v => v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? '$' + (v / 1e9).toFixed(1) + 'B' : v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US') : v >= 1 ? '$' + v.toFixed(2) : '$' + v.toFixed(4);
const pct = v => v == null || isNaN(v) ? '' : '<em class="' + (v >= 0 ? 'up' : 'down') + '" style="font-style:normal">' + (v >= 0 ? '▲' : '▼') + Math.abs(v).toFixed(1) + '%</em>';
async function loadMarkets() {
  let bar = document.getElementById('mkt-bar');
  const nav = document.querySelector('nav');
  if (!bar && nav && !document.body.dataset.noMkt) { bar = document.createElement('div'); bar.id = 'mkt-bar'; bar.className = 'mkt-bar'; bar.setAttribute('aria-label', 'Crypto market'); nav.after(bar); }
  try {
    const m = await api('/api/markets');
    window.__mkt = m; document.dispatchEvent(new CustomEvent('markets', { detail: m }));
    if (!bar) return;
    // Nasdaq 100 and S&P 500 futures first (traders' main reference), then crypto
    const idx = (m.indices || []).map(x => '<span class="mi idx" title="' + esc(x.name) + '"><b>' + esc(x.sym) + '</b><span>' + Number(x.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</span>' + pct(x.change24h) + '</span>');
    const parts = idx.length ? [...idx, '<span class="sep"></span>'] : [];
    parts.push(...(m.coins || []).map((c, i) => '<span class="mi' + (i >= 4 ? ' minor' : '') + '"><b>' + esc(c.sym) + '</b><span>' + usd(c.price) + '</span>' + pct(c.change24h) + '</span>'));
    if (m.global && m.global.marketCap) parts.push('<span class="sep"></span><span class="mi"><b>Mkt cap</b><span>' + usd(m.global.marketCap) + '</span>' + pct(m.global.change24h) + '</span>', '<span class="mi"><b>BTC dom</b><span>' + m.global.btcDominance.toFixed(1) + '%</span></span>');
    if (m.fearGreed) parts.push('<span class="sep"></span><span class="mi"><b>Fear &amp; Greed</b><span class="fg ' + fgClass(m.fearGreed.value) + '">' + m.fearGreed.value + ' · ' + esc(m.fearGreed.label) + '</span></span>');
    parts.push('<span class="src">Data: ' + (idx.length ? 'futures delayed · ' : '') + '<a href="https://www.coingecko.com/" target="_blank" rel="noopener">CoinGecko</a> · <a href="https://alternative.me/crypto/fear-and-greed-index/" target="_blank" rel="noopener">Alternative.me</a></span>');
    bar.innerHTML = parts.join('');
  } catch { if (bar && !bar.innerHTML) bar.remove(); }
}

// 🔔 HIGH ALERTs as browser notifications (web push). Hidden where the browser can't do it (e.g. iPhone Safari outside an installed app).
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function b64ToBytes(b64) { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); }
async function pushState() {
  if (!pushOk()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = reg && await reg.pushManager.getSubscription();
  return sub ? 'on' : 'off';
}
function toast(msg) {
  let t = document.getElementById('in-toast');
  if (!t) { t = document.createElement('div'); t.id = 'in-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3600);
}
async function togglePush(btn) {
  btn.disabled = true;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    const cur = await reg.pushManager.getSubscription();
    if (cur) {
      await fetch(API + '/api/push/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: cur.endpoint }) }).catch(() => {});
      await cur.unsubscribe();
      toast('Alerts turned off.');
    } else {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('Notifications are blocked in your browser settings.'); return; }
      const { key } = await fetch(API + '/api/push/key').then(r => r.json());
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
      const r = await fetch(API + '/api/push/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
      if (!r.ok) throw new Error('subscribe failed');
      toast('🔔 You will get HIGH ALERTs as notifications — at most a few a day.');
    }
  } catch { toast('Could not change alerts. Please try again.'); }
  finally { btn.disabled = false; paintAllPush(); }
}
async function paintPush(btn) {
  const st = await pushState().catch(() => 'unsupported');
  if (st === 'unsupported') { btn.hidden = true; return; }
  btn.hidden = false;
  btn.classList.toggle('on', st === 'on');
  btn.title = st === 'on' ? 'HIGH ALERT notifications are on — click to turn off' : st === 'denied' ? 'Notifications are blocked in your browser settings' : 'Get HIGH ALERTs as browser notifications';
  btn.querySelector('span').textContent = btn.hasAttribute('data-push') ? (st === 'on' ? '✓ HIGH ALERT notifications are on' : 'Turn on HIGH ALERT notifications') : (st === 'on' ? 'Alerts on' : 'Alerts');
  const box = btn.closest('section'), s = box && box.querySelector('[data-push-state]');
  if (s) s.textContent = st === 'on' ? 'Click again to turn them off.' : st === 'denied' ? 'Notifications are blocked — allow them for instantnews24.net in your browser settings.' : '';
}
// after a change every switch on the page shows the new state (nav button + the big one on /alerts.html)
const paintAllPush = () => { for (const o of document.querySelectorAll('.push-btn, [data-push]')) paintPush(o); };
// 14 Dec: the same switch as a big button on the alerts page; iPhone gets the Add-to-Home-Screen steps instead
function setupPushCards() {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  for (const b of document.querySelectorAll('[data-push]')) {
    const box = b.closest('section');
    if (pushOk()) { b.onclick = () => togglePush(b); paintPush(b); }
    else if (box) { const el = box.querySelector(isIOS ? '[data-push-ios]' : '[data-push-no]'); if (el) el.hidden = false; }
  }
}
function setupPush() {
  const right = document.querySelector('.nav-right');
  if (!right || !pushOk()) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'push-btn'; btn.hidden = true;
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg><span>Alerts</span>';
  btn.onclick = () => togglePush(btn);
  right.insertBefore(btn, document.getElementById('live-status') || right.querySelector('.hamburger'));
  paintPush(btn);
  // an installable app (Add to Home Screen)
  if (!document.querySelector('link[rel="manifest"]')) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = '/manifest.webmanifest'; document.head.appendChild(l); }
}

document.addEventListener('DOMContentLoaded', () => {
  setupMenu();
  setupPush();
  setupPushCards();
  loadStatus();
  every(loadStatus, 60000);
  loadMarkets(); every(loadMarkets, 60000);
  countView();
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
});
