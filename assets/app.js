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

// Cookie-free page counter: sends only the page path, nothing about the visitor
function countView() {
  try {
    const p = location.pathname.replace(/\.html$/, '') || '/';
    if (navigator.sendBeacon) navigator.sendBeacon(API + '/api/hit?p=' + encodeURIComponent(p));
    else fetch(API + '/api/hit?p=' + encodeURIComponent(p), { method: 'POST', keepalive: true });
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

document.addEventListener('DOMContentLoaded', () => {
  setupMenu();
  loadStatus();
  setInterval(loadStatus, 60000);
  loadMarkets(); setInterval(loadMarkets, 60000);
  countView();
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
});
