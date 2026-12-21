#!/usr/bin/env python3
"""Ticker pages (10 Dec 2026): /ticker/<T>.html for every stock or coin we have written about at least 3 times,
plus /ticker/index.html. People search "NVDA news" or "why is Tesla stock down" — these pages answer with our
latest headlines on that name and a button for personal Telegram alerts (t.me/InstantNewsLiveBot?start=follow_T).
Uses the page shell of tools/build_data.py. Run by GitHub Actions every 15 minutes.
"""
import os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_data as bd

SITE, ROOT, esc = bd.SITE, bd.ROOT, bd.esc
SHARE = "https://n.instantnews24.net"
BOT = "https://t.me/InstantNewsLiveBot"
NAMES = {
    "NVDA": "Nvidia", "AAPL": "Apple", "TSLA": "Tesla", "MSFT": "Microsoft", "AMZN": "Amazon", "META": "Meta Platforms",
    "GOOGL": "Alphabet (Google)", "GOOG": "Alphabet (Google)", "AMD": "AMD", "NFLX": "Netflix", "INTC": "Intel", "AVGO": "Broadcom",
    "TSM": "TSMC", "ORCL": "Oracle", "IBM": "IBM", "PLTR": "Palantir", "COIN": "Coinbase", "MSTR": "Strategy (MicroStrategy)",
    "JPM": "JPMorgan Chase", "GS": "Goldman Sachs", "BA": "Boeing", "DIS": "Disney", "WMT": "Walmart", "XOM": "Exxon Mobil",
    "CVX": "Chevron", "UNH": "UnitedHealth", "LLY": "Eli Lilly", "NVO": "Novo Nordisk", "BABA": "Alibaba", "SMCI": "Super Micro Computer",
    "ARM": "Arm Holdings", "ANT": "Anthropic", "C": "Citigroup", "CRWV": "CoreWeave", "WLFI": "World Liberty Financial", "SPY": "SPDR S&P 500 ETF", "QQQ": "Invesco QQQ (Nasdaq 100)", "BTC": "Bitcoin", "ETH": "Ethereum", "SOL": "Solana", "XRP": "XRP", "DOGE": "Dogecoin", "SPCX": "SpaceX",
}
CRYPTO = {"BTC", "ETH", "SOL", "XRP", "DOGE"}
CSS_EXTRA = """  <style>
    .tk-cta { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; background: var(--bg2); border: 1px solid var(--border); border-radius: 14px; padding: 16px 20px; margin-bottom: 20px; }
    .tk-cta p { margin: 0; font-size: 14px; color: #d6d6d6; }
    .tk-btn { display: inline-block; padding: 10px 16px; border-radius: 10px; background: #229ed9; color: #fff; font-weight: 700; text-decoration: none; white-space: nowrap; }
    .tk-alert { color: var(--red2); font: 700 11px 'DM Mono', monospace; letter-spacing: .06em; margin-right: 6px; }
    .tk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    .tk-grid a { display: block; padding-right: 52px !important; background: var(--bg3); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; text-decoration: none; color: inherit; }
    .tk-grid b { display: block; font: 600 16px 'DM Mono', monospace; }
    .tk-grid span { font-size: 12px; color: var(--gray); }
    .tk-about h2 { font-size: 17px; margin: 0 0 8px; } .tk-about .dtext { margin: 0; line-height: 1.6; }
    .tk-upd { margin: 8px 0 0; font-size: 12px; color: var(--gray); }
    .rel h3 a { color: inherit; text-decoration: none; } .rel h3 a:hover { color: var(--red2); }
    .tk-why { border-color: rgba(255,45,45,.35); }
    .tk-why h2 { font-size: 18px; margin: 0 0 6px; }
    .tk-move { font: 600 15px 'DM Mono', monospace; margin: 0 0 8px; } .tk-move.up { color: var(--green2); } .tk-move.down { color: var(--red2); }
    .tk-why .dtext { margin: 0; line-height: 1.65; }
    .tk-watch { display: inline-block; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border); color: var(--white); font-weight: 600; text-decoration: none; white-space: nowrap; }
    .tk-watch:hover { border-color: rgba(255,45,45,.5); }
    .tk-cta .tk-btns { display: flex; flex-wrap: wrap; gap: 8px; }
    .tk-movers { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .tk-movers a { font: 13px 'DM Mono', monospace; border: 1px solid var(--border); border-radius: 100px; padding: 6px 12px; text-decoration: none; color: var(--white); }
    .tk-movers a.up b { color: var(--green2); } .tk-movers a.down b { color: var(--red2); }
  </style>
"""


ABOUT = {}  # ticker -> {"name", "about", "updated_at"} from the bot (/api/ticker-about), 11 Dec 2026
# a "why" text must read as a plain statement about the stock: no talk about headlines, no second thoughts, no first person
WHY_BAD = re.compile(r"\bheadlines?\b|\bclosest\b|\bwait\b|\brevised\b|\bframing\b|\blet me\b|\bactually\b|\bmy own\b|\bI(['’]m|['’]ll| am| will| should| need)\b"
                     r"|(n['’]t|\bnot) (state|say|give|mention|specify|provide|explain)|\bno (stated )?(cause|reason|explanation)\b|not (stated|given|specified)", re.I)
WHY = {}  # ticker -> latest {"day", "pct", "price", "text", "updated_at"} from /api/ticker-why (19 Dec 2026): stocks moving ≥ 3% on the day


def why_block(t, label, kind):
    """'Why is X down today?' — shown for today's move, or the last session's until the next one starts."""
    w = WHY.get(t)
    if not w:
        return "", ""
    day = datetime.date.fromisoformat(w["day"])
    today = bd.to_et(datetime.datetime.now(datetime.timezone.utc).isoformat()).date()
    if (today - day).days > 3:
        return "", ""
    up = float(w["pct"]) > 0
    pct = f'{"+" if up else "−"}{abs(float(w["pct"])):.1f}%'
    word = "stock" if kind == "stock" else "price"
    if day == today:
        q = f"Why is {label} {word} {'up' if up else 'down'} today?"
    else:
        q = f"Why did {label} {word} {'rise' if up else 'fall'} on {bd.short_date(day)}?"
    html = (f'      <section class="dcard tk-why"><h2>{esc(q)}</h2><p class="tk-move {"up" if up else "down"}">{"📈" if up else "📉"} {pct} on the day · {esc(bd.short_date(day))}</p>'
            f'<p class="dtext">{esc(w["text"])}</p><p class="tk-upd">From our own headlines · updated {esc(bd.hm(w["updated_at"]))}</p></section>\n')
    return html, f"{q} {w['text']}"


def name_of(t):
    return NAMES.get(t) or (ABOUT.get(t) or {}).get("name") or t


def ticker_page(t, n, rows):
    nm = name_of(t)
    kind = "crypto" if t in CRYPTO else "stock"
    label = f"{nm} ({t})" if nm != t else f"${t}"
    items = []
    for r in rows:
        h = re.sub(r"\s+", " ", r["headline"]).strip()
        body = "\n".join([l for l in (r.get("content") or "").split("\n") if l.strip()][:3])
        when = bd.to_et(r["created_at"])
        stamp = f"{bd.short_date(when.date())}, {bd.hm(r['created_at'])}"
        items.append(f'        <div class="rel"><h3>{"<span class=tk-alert>HIGH ALERT</span>" if r.get("high_alert") else ""}<a href="{SHARE}/n/{r["id"]}">{esc(h)}</a></h3><time datetime="{esc(r["created_at"])}">{stamp}</time>'
                     + (f'<div class="dtext">{esc(body[:600])}</div>' if body else "") + "</div>")
    latest = re.sub(r"\s+", " ", rows[0]["headline"]).strip() if rows else ""
    title = f"{nm} ({t}) News Today — Latest Headlines | InstantNews"
    ab = ABOUT.get(t) or {}
    about = (ab.get("about") or "").strip()
    desc = (f"{nm} ({t}) news today: {about}" if about else f"Latest {nm} ({t}) news and market-moving headlines, as they happen. Most recent: {latest}")[:300]
    why_html, why_desc = why_block(t, label, kind)
    if why_desc:
        desc = why_desc[:300]
    about_html = (f'      <section class="dcard tk-about"><h2>About {esc(label)}</h2><p class="dtext">{esc(about)}</p>'
                  f'<p class="tk-upd">Summary of our recent headlines · updated {esc(bd.short_date(bd.to_et(ab["updated_at"]).date()))}</p></section>\n') if about else ""
    body = (f'      <div class="dcrumb"><a href="/ticker/">Tickers</a> / {esc(t)}</div>\n'
            + why_html + about_html +
            f'      <div class="tk-cta"><p>🔔 Get every <b>{esc(label)}</b> headline as a private Telegram message — free.</p><div class="tk-btns"><a class="tk-btn" href="{BOT}?start=follow_{t}" target="_blank" rel="noopener">Get {esc(t)} alerts</a><a class="tk-watch" href="/watchlist.html?add={t}">★ Add to my watchlist</a></div></div>\n'
            f'      <section class="dcard">\n' + ("\n".join(items) or '        <p class="dtext">No headlines yet.</p>') + '\n      </section>\n'
            f'      <p class="dlinks">All market news live: <a href="/news.html">breaking news</a> · <a href="/calendar.html">economic calendar</a> · <a href="https://t.me/FastestNewsFeed" target="_blank" rel="noopener">Telegram @FastestNewsFeed</a> · <a href="/ticker/">all tickers</a></p>\n'
            '      <p class="dnote">Headlines as published by InstantNews, newest first, times in New York time (ET). News and information only — not financial advice.</p>')
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": title, "description": desc, "url": f"{SITE}/ticker/{t}.html",
          "about": {"@type": "Thing", "name": nm}, "publisher": {"@type": "Organization", "name": "InstantNews", "url": SITE}}
    html = bd.page(f"ticker/{t}.html", title, desc, f'{esc(nm)} <span>News</span>', f"${esc(t)} — latest headlines, as they happen", body, ld)
    return html.replace("</head>", CSS_EXTRA + "</head>", 1)


def main():
    changed = []
    try:
        for a in bd.get("/api/ticker-about"):
            if (a.get("about") or "").strip():
                ABOUT[a["ticker"]] = a
    except Exception as e:
        print("ticker about: not available", e)
    try:
        for w in bd.get("/api/ticker-why"):  # newest day first
            if WHY_BAD.search(w.get("text") or "") or len((w.get("text") or "").split()) > 60:
                continue  # 21 Dec 2026: a model note ("The headlines don't state…", "Wait—… Revised:") reached the ANT page
            WHY.setdefault(w["ticker"], w)
    except Exception as e:
        print("ticker why: not available", e)
    tickers = [x for x in bd.get("/api/tickers?min=3") if re.fullmatch(r"[A-Z]{1,5}", x.get("ticker") or "")][:200]
    built = []
    for x in tickers:
        t = x["ticker"]
        try:
            rows = bd.get(f"/api/news?ticker={t}&limit=30")
        except Exception as e:
            print("skip", t, e)
            continue
        if len(rows) < 3:
            continue
        bd.write(f"ticker/{t}.html", ticker_page(t, x["n"], rows), changed)
        built.append((t, x["n"], rows[0]["created_at"]))
    grid = "\n".join(f'          <div class="tk-card-wrap"><a href="/ticker/{t}.html"><b>{esc(t)}</b><span>{esc(name_of(t))} · {n} headlines</span></a>'
                     f'<button type="button" class="pk-chip" data-term="${esc(t)}" aria-pressed="false" aria-label="Alerts for {esc(t)}" title="Get {esc(t)} alerts on Telegram">🔔</button></div>' for t, n, _ in built)
    have = {t for t, _, _ in built}
    last_day = max((w["day"] for w in WHY.values()), default="")
    mv = sorted([(t, w) for t, w in WHY.items() if w["day"] == last_day and t in have], key=lambda x: -abs(float(x[1]["pct"])))[:12]
    movers = ""
    if mv:
        d = datetime.date.fromisoformat(last_day)
        chips = "".join(f'<a class="{"up" if float(w["pct"]) > 0 else "down"}" href="/ticker/{t}.html">${esc(t)} <b>{"+" if float(w["pct"]) > 0 else "−"}{abs(float(w["pct"])):.1f}%</b></a>' for t, w in mv)
        movers = (f'      <section class="dcard"><h2>Biggest movers — {esc(bd.short_date(d))}</h2><p class="dtext">Stocks that moved 3% or more, each with the reason from our headlines. Tap one to see why.</p>'
                  f'<div class="tk-movers">{chips}</div></section>\n')
    body = (movers + f'      <section class="dcard" data-picker><h2>Stocks &amp; crypto in the news</h2>\n'
            '        <p class="dtext" style="margin-bottom:14px">Open a ticker for its latest headlines — or tap 🔔 on the ones you want alerts for, add your own, and send them all to Telegram in one click. Free.</p>\n'
            f'        <div class="tk-grid">\n{grid}\n        </div>\n'
            '        <div class="pk-group"><div class="pk-label">Add your own ticker or word</div>\n'
            '          <form class="pk-add" autocomplete="off"><input maxlength="40" placeholder="e.g. COIN, NFLX, BTC, tariffs" aria-label="Add a ticker or a word"><button type="submit">Add</button></form>\n'
            '          <div class="pk-chips pk-extra" style="margin-top:10px"></div></div>\n'
            '        <div class="pk-bar pk-sticky"><span class="pk-count">Nothing selected yet</span><button type="button" class="pk-go" disabled>Send to Telegram →</button></div>\n'
            '        <div class="pk-msg" role="status" aria-live="polite"></div>\n'
            '      </section>\n'
            '      <script src="/assets/picker.js" defer></script>\n'
            '      <p class="dlinks">More alerts (Fed, US data, HIGH ALERTs): <a href="/alerts.html#picker">alerts page</a> · Live: <a href="/news.html">breaking news</a> · <a href="/calendar.html">economic calendar</a> · <a href="/data/">data archive</a></p>')
    idx = bd.page("ticker/", "Stock & Crypto News by Ticker — InstantNews", "Latest market-moving headlines for every stock and coin in the news: Nvidia, Tesla, Apple, Bitcoin and more — with free Telegram alerts per ticker.",
                  'Ticker <span>News</span>', "Headlines by stock and coin — tap 🔔 for free alerts", body)
    bd.write("ticker/index.html", idx.replace("</head>", CSS_EXTRA + "</head>", 1), changed)
    sp = os.path.join(ROOT, "sitemap.xml")
    sm = open(sp, encoding="utf-8").read()
    urls = [f"  <url><loc>{SITE}/ticker/</loc><changefreq>daily</changefreq><priority>0.6</priority></url>"]
    urls += [f"  <url><loc>{SITE}/ticker/{t}.html</loc><lastmod>{last[:10]}</lastmod><changefreq>daily</changefreq><priority>0.5</priority></url>" for t, _, last in built]
    block = "<!-- TICKERS:START -->\n" + "\n".join(urls) + "\n  <!-- TICKERS:END -->"
    sm2 = re.sub(r"<!-- TICKERS:START -->.*?<!-- TICKERS:END -->", lambda m: block, sm, count=1, flags=re.S) if "<!-- TICKERS:START -->" in sm else sm.replace("</urlset>", "  " + block + "\n</urlset>")
    if sm2 != sm:
        open(sp, "w", encoding="utf-8").write(sm2)
        changed.append("sitemap.xml")
    print(f"{len(built)} ticker pages, changed: {len(changed)} files")


if __name__ == "__main__":
    sys.exit(main())
