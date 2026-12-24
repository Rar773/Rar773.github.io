#!/usr/bin/env python3
"""My watchlist (19 Dec 2026): /watchlist.html — the visitor picks stocks and coins and sees only their news, price move,
the reason for today's move and the next earnings date. The list lives in the browser (localStorage), no account.
Data: the bot's /api/quotes, /api/news?ticker=, /api/ticker-why, /api/earnings. Page shell from tools/build_data.py.
Run by GitHub Actions with the other builders (so the navigation stays the same as everywhere).
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_data as bd
import build_tickers as bt

SITE, ROOT, esc = bd.SITE, bd.ROOT, bd.esc

CSS = """  <style>
    .wl-add { display: flex; gap: 8px; margin: 14px 0 10px; }
    .wl-add input { flex: 1; min-width: 0; background: var(--bg3); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; color: var(--white); font: 15px 'DM Sans', sans-serif; }
    .wl-add input:focus { outline: 2px solid rgba(255,45,45,.5); outline-offset: 1px; }
    .wl-add button, .wl-tg { background: var(--red); color: #fff; border: 0; border-radius: 10px; padding: 12px 18px; font: 700 14px 'DM Sans', sans-serif; cursor: pointer; white-space: nowrap; }
    .wl-sug { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 13px; color: var(--gray); }
    .wl-sug button { background: none; border: 1px solid var(--border); border-radius: 100px; color: var(--white); padding: 6px 12px; font: 13px 'DM Mono', monospace; cursor: pointer; }
    .wl-sug button:hover { border-color: rgba(255,45,45,.5); }
    .wl-msg { font-size: 13px; margin-top: 8px; min-height: 18px; color: var(--red2); }
    .wl-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin: 4px 0 18px; font-size: 13px; color: var(--gray); }
    .wl-tg { background: #229ed9; padding: 10px 16px; }
    .wl-tg[disabled] { opacity: .5; cursor: default; }
    .wl-card { background: var(--bg2); border: 1px solid var(--border); border-radius: 14px; padding: 18px 20px; margin-bottom: 14px; }
    .wl-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
    .wl-sym { font: 600 22px 'DM Mono', monospace; color: var(--white); text-decoration: none; }
    a.wl-sym:hover { color: var(--red2); }
    .wl-name { color: var(--gray); font-size: 14px; flex: 1; min-width: 80px; }
    .wl-px { font: 16px 'DM Mono', monospace; color: var(--white); }
    .wl-chg { font: 600 15px 'DM Mono', monospace; } .wl-chg.up { color: var(--green2); } .wl-chg.down { color: var(--red2); }
    .wl-x { margin-left: auto; background: none; border: 1px solid var(--border); color: var(--gray); border-radius: 8px; width: 32px; height: 32px; cursor: pointer; font-size: 16px; line-height: 1; }
    .wl-x:hover { color: var(--white); border-color: rgba(255,45,45,.5); }
    .wl-why { margin: 12px 0 0; font-size: 14px; line-height: 1.6; color: #d6d6d6; border-left: 2px solid var(--red); padding-left: 12px; }
    .wl-why b { color: var(--white); }
    .wl-earn { margin: 10px 0 0; font: 13px 'DM Mono', monospace; color: var(--amber); }
    .wl-news { list-style: none; margin: 12px 0 0; padding: 0; }
    .wl-news li { padding: 8px 0; border-top: 1px solid var(--border); font-size: 14px; line-height: 1.5; }
    .wl-news a { color: #e6e6e6; text-decoration: none; } .wl-news a:hover { color: var(--red2); }
    .wl-news time { display: block; font: 11px 'DM Mono', monospace; color: var(--gray); margin-top: 2px; }
    .wl-news .none { color: var(--gray); }
    .wl-links { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 12px; font-size: 13px; }
    .wl-links a { color: var(--red2); text-decoration: none; }
    .wl-empty { text-align: center; color: var(--gray); padding: 34px 10px; border: 1px dashed var(--border); border-radius: 14px; font-size: 15px; line-height: 1.7; }
    .faq { margin-top: 40px; } .faq h2 { font-family: 'Bebas Neue', sans-serif; font-size: 30px; font-weight: 400; letter-spacing: .03em; margin-bottom: 8px; }
    .faq details { border-bottom: 1px solid var(--border); padding: 16px 0; }
    .faq summary { cursor: pointer; font-weight: 500; font-size: 15px; list-style: none; display: flex; justify-content: space-between; gap: 12px; }
    .faq summary::after { content: '+'; color: var(--red); font-family: 'DM Mono', monospace; }
    .faq details[open] summary::after { content: '−'; }
    .faq p { color: #aaa; font-size: 14px; line-height: 1.8; margin-top: 10px; }
    @media (max-width: 640px) { .wl-card { padding: 16px; } .wl-sym { font-size: 19px; } .wl-add button { padding: 12px 14px; } }
  </style>
"""

FAQ = [
    ("Do I need an account?", "No. Your list is saved in this browser only, so it is there when you come back. Nothing is sent to us except the ticker symbols needed to load their prices and news."),
    ("What can I add?", "Any US-listed stock by its ticker (NVDA, TSLA, MU…), the well-known ones by name (Nvidia, Tesla), and the big coins: BTC, ETH, SOL, XRP and DOGE. Up to 20 at a time."),
    ("How fresh is it?", "Prices refresh every minute and can be delayed by a few minutes. Headlines are our own live feed — the same ones we publish on Telegram and X within seconds."),
    ("What is “Why it is moving”?", "When a stock on your list moves 3% or more on the day, we add a short explanation built from our own headlines about it. If our headlines do not explain the move, we show nothing rather than guess."),
    ("Can I get these as alerts?", "Yes — “Alerts for my list on Telegram” sends your whole list to our Telegram bot in one click, and you get every headline about those names as a private message. Free."),
]

JS = r"""  <script>
    (function () {
      const NAMES = __NAMES__, PAGES = new Set(__PAGES__), CRYPTO = new Set(['BTC', 'ETH', 'SOL', 'XRP', 'DOGE']);
      const KEY = 'in_watchlist', MAX = 20, SHARE = 'https://n.instantnews24.net', BOT = 'https://t.me/InstantNewsLiveBot';
      const byName = {}; for (const [t, n] of Object.entries(NAMES)) { byName[n.toLowerCase()] = t; byName[n.toLowerCase().replace(/ \(.*$/, '')] = t; }
      Object.assign(byName, { google: 'GOOGL', facebook: 'META', meta: 'META', bitcoin: 'BTC', ethereum: 'ETH', micron: 'MU', nike: 'NKE', microstrategy: 'MSTR' });
      let mem = [];
      const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter(x => /^[A-Z]{1,5}$/.test(x)).slice(0, MAX) : []; } catch (e) { return mem; } };
      const save = l => { mem = l; try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} };
      const box = document.getElementById('wl'), msg = document.getElementById('wl-msg'), bar = document.getElementById('wl-bar');
      const state = { quotes: {}, why: {}, earn: {}, news: {} };
      const fmtPx = p => p >= 1000 ? p.toLocaleString('en-US', { maximumFractionDigits: 0 }) : p >= 1 ? p.toFixed(2) : p.toFixed(4);
      const etToday = () => new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/^(\d+)\/(\d+)\/(\d+).*$/, '$3-$1-$2');
      const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
      function resolve(raw) {
        const v = raw.trim().replace(/^\$/, ''); if (!v) return null;
        if (byName[v.toLowerCase()]) return byName[v.toLowerCase()];
        return /^[A-Za-z]{1,5}$/.test(v) ? v.toUpperCase() : null;
      }
      function add(raw) {
        const t = resolve(raw), l = load();
        if (!t) { msg.textContent = 'Type a ticker like NVDA or a name like Tesla.'; return false; }
        if (l.includes(t)) { msg.textContent = '$' + t + ' is already on your list.'; return false; }
        if (l.length >= MAX) { msg.textContent = 'Your list is full (' + MAX + '). Remove one first.'; return false; }
        save([t, ...l]); msg.textContent = ''; paint(); refresh(true); return true;
      }
      function card(t) {
        const q = state.quotes[t], w = state.why[t], e = state.earn[t], n = state.news[t], nm = NAMES[t] || (e && e.name) || '';
        const chg = q && q.chg != null ? '<span class="wl-chg ' + (q.chg >= 0 ? 'up' : 'down') + '">' + (q.chg >= 0 ? '+' : '−') + Math.abs(q.chg).toFixed(2) + '%</span>' : '';
        const earn = e ? '<p class="wl-earn">💼 ' + (e.date >= etToday() ? 'Reports ' + esc(day(e.date)) + (e.time === 'bmo' ? ' · before the open' : e.time === 'amc' ? ' · after the close' : '') + (e.epsForecast ? ' · EPS est. ' + esc(e.epsForecast) : '')
          : 'Reported ' + esc(day(e.date)) + (e.move ? ' · stock ' + (e.move.pct > 0 ? '+' : '−') + Math.abs(e.move.pct).toFixed(1) + '% (' + esc(e.move.label) + ')' : '')) + ' · <a href="/earnings.html" style="color:inherit">calendar</a></p>' : '';
        const news = n === undefined ? '<li class="none">Loading headlines…</li>' : n.length ? n.map(x => '<li><a href="' + SHARE + '/n/' + x.id + '">' + (x.high_alert ? '🚨 ' : '') + esc(x.headline) + '</a><time datetime="' + esc(x.created_at) + '">' + timeAgo(x.created_at) + '</time></li>').join('')
          : '<li class="none">No headlines from us about $' + t + ' yet.</li>';
        return '<article class="wl-card" data-t="' + t + '"><div class="wl-head">' +
          (PAGES.has(t) ? '<a class="wl-sym" href="/ticker/' + t + '.html">$' + t + '</a>' : '<span class="wl-sym">$' + t + '</span>') +
          '<span class="wl-name">' + esc(nm) + '</span>' + (q ? '<span class="wl-px">$' + fmtPx(q.price) + '</span>' : '') + chg +
          '<button class="wl-x" type="button" data-rm="' + t + '" aria-label="Remove ' + t + ' from my list" title="Remove">×</button></div>' +
          (w ? '<p class="wl-why"><b>Why it is moving:</b> ' + esc(w.text) + '</p>' : '') + earn +
          '<ul class="wl-news">' + news + '</ul>' +
          '<div class="wl-links"><a href="' + BOT + '?start=follow_' + t + '" target="_blank" rel="noopener">🔔 Telegram alerts for $' + t + '</a>' + (PAGES.has(t) ? '<a href="/ticker/' + t + '.html">All $' + t + ' news →</a>' : '') + '</div></article>';
      }
      function paint() {
        const l = load();
        bar.hidden = !l.length;
        document.getElementById('wl-count').textContent = l.length + (l.length === 1 ? ' name' : ' names') + ' on your list · saved in this browser';
        box.innerHTML = l.length ? l.map(card).join('') : '<div class="wl-empty">Your list is empty.<br>Add a stock or coin above — for example NVDA, TSLA or BTC.</div>';
      }
      async function refresh(withNews) {
        const l = load(); if (!l.length) return;
        api('/api/quotes?t=' + l.join(',')).then(q => { state.quotes = q || {}; paint(); }).catch(() => {});
        if (!withNews) return;
        api('/api/ticker-why').then(rows => { const today = etToday(); state.why = {}; for (const r of rows || []) if (r.day === today && !state.why[r.ticker]) state.why[r.ticker] = r; paint(); }).catch(() => {});
        api('/api/earnings?days=14').then(rows => { state.earn = {}; const today = etToday(); for (const r of rows || []) { const c = state.earn[r.symbol]; if (!c || (c.date < today && r.date >= c.date)) state.earn[r.symbol] = r; } paint(); }).catch(() => {});
        for (const t of l) { try { state.news[t] = (await api('/api/news?ticker=' + t + '&limit=3')) || []; } catch (e) { if (state.news[t] === undefined) state.news[t] = []; } paint(); }
      }
      document.getElementById('wl-form').addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); if (add(i.value)) i.value = ''; });
      document.getElementById('wl-sug').addEventListener('click', e => { const b = e.target.closest('button[data-add]'); if (b) add(b.dataset.add); });
      box.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; save(load().filter(x => x !== b.dataset.rm)); paint(); });
      document.getElementById('wl-tg').addEventListener('click', async e => {
        const b = e.currentTarget, l = load(); if (!l.length) return;
        b.disabled = true; msg.textContent = 'Opening Telegram…';
        try {
          const r = await fetch(API + '/api/follow-preset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ terms: l.map(t => '$' + t) }) });
          const j = await r.json(); if (!j.success) throw new Error(j.error || 'error');
          msg.innerHTML = 'If Telegram did not open, <a href="' + j.url + '" target="_blank" rel="noopener" style="color:var(--red2)">tap here</a>, then press <b>Start</b>.';
          location.href = j.url;
        } catch (err) { msg.textContent = 'Could not reach our server — please try again in a minute.'; }
        b.disabled = false;
      });
      const q = new URLSearchParams(location.search).get('add');
      if (q) { add(q); history.replaceState(null, '', location.pathname); }
      paint(); refresh(true);
      setInterval(() => { if (!document.hidden) refresh(false); }, 60000);
      setInterval(() => { if (!document.hidden) refresh(true); }, 180000);
    })();
  </script>
"""


def main():
    pages = sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, "ticker")) if re.fullmatch(r"[A-Z]{1,5}\.html", f))
    names = {t: n for t, n in bt.NAMES.items()}
    try:
        for a in bd.get("/api/ticker-about"):
            if a.get("name") and a["ticker"] not in names:
                names[a["ticker"]] = a["name"]
    except Exception as e:
        print("watchlist: names not available", e)
    sug = "".join(f'<button type="button" data-add="{t}">{t}</button>' for t in ["NVDA", "TSLA", "AAPL", "MSFT", "AMZN", "META", "BTC", "ETH"])
    body = (
        '      <section class="dcard"><h2>Build your list</h2>\n'
        '        <p class="dtext">Add the stocks and coins you follow. You will see only their headlines, how they are moving, why — and when they report earnings.</p>\n'
        '        <form class="wl-add" id="wl-form" autocomplete="off"><label class="sr-only" for="wl-in" style="position:absolute;left:-9999px">Ticker or company name</label>'
        '<input id="wl-in" maxlength="30" placeholder="Ticker or name — e.g. NVDA, Tesla, BTC" inputmode="text"><button type="submit">Add</button></form>\n'
        f'        <div class="wl-sug" id="wl-sug"><span>Popular:</span>{sug}</div>\n'
        '        <div class="wl-msg" id="wl-msg" role="status" aria-live="polite"></div>\n'
        '      </section>\n'
        '      <div class="wl-bar" id="wl-bar" hidden><span id="wl-count"></span><button type="button" class="wl-tg" id="wl-tg">🔔 Alerts for my list on Telegram</button></div>\n'
        '      <div id="wl"><div class="wl-empty">Your list is empty.<br>Add a stock or coin above — for example NVDA, TSLA or BTC.</div></div>\n'
        '      <noscript><p class="dtext">The watchlist needs JavaScript. You can still browse <a href="/ticker/">news by ticker</a>.</p></noscript>\n'
        '      <p class="dlinks">More: <a href="/ticker/">all tickers</a> · <a href="/earnings.html">earnings calendar</a> · <a href="/calendar.html">economic calendar</a> · <a href="/alerts.html">personal Telegram alerts</a></p>\n'
        '      <p class="dnote">Prices can be delayed by a few minutes. News and information only — not financial advice.</p>\n'
        '      <section class="faq" aria-labelledby="faq-h">\n        <h2 id="faq-h">Questions &amp; answers</h2>\n'
        + "\n".join(f"        <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in FAQ)
        + "\n      </section>\n" + CSS + JS.replace("__NAMES__", json.dumps(names, ensure_ascii=False)).replace("__PAGES__", json.dumps(pages))
    )
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}
    html = bd.page("watchlist.html", "My Watchlist — News, Moves & Earnings for Your Stocks | InstantNews",
                   "Build a free watchlist of stocks and crypto: only their breaking headlines, today's price move with the reason, and upcoming earnings. No account needed.",
                   "My <span>Watchlist</span>", "Only the stocks and coins you follow — their news, their moves and why. Free, no account.", body, ld)
    changed = []
    bd.write("watchlist.html", html, changed)
    print("watchlist.html", "updated" if changed else "unchanged")


if __name__ == "__main__":
    main()
