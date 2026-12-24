#!/usr/bin/env python3
"""Daily data pages for search engines (10 Dec 2026): one page per trading day.

  /data/imbalance/YYYY-MM-DD.html   MOO & MOC order imbalances (S&P 500, Nasdaq 100, Dow, Mag 7) + the analysis
  /data/us-economic/YYYY-MM-DD.html US economic releases of the day, actual vs forecast
  /data/index.html                  archive of both

People search exactly this ("MOC imbalance today", "CPI November 2026 actual vs forecast"). The numbers come from the
bot's API, the same ones the live pages show. Run by GitHub Actions together with tools/build_articles.py.
"""
import html, json, os, re, sys, urllib.request, datetime

API = os.environ.get("API", "https://bot-production-77f512be.up.railway.app")
SITE = "https://instantnews24.net"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
esc = lambda s: html.escape(str(s if s is not None else ""), quote=True)


def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": "instantnews-data/1", "Origin": SITE})
    j = json.load(urllib.request.urlopen(req, timeout=40))
    if not j.get("success"):
        raise RuntimeError(j)
    return j["data"]


def clip(text, n=158):
    """Search results show about 155 characters: end at a whole sentence when one fits, else at a whole word."""
    t = re.sub(r"\s+", " ", str(text or "")).strip()
    if len(t) <= n:
        return t
    ends = [m.end() for m in re.finditer(r"[.!?](?= )", t[:n + 1]) if m.end() >= 80]
    if ends:
        return t[:ends[-1]]
    return re.sub(r"[\s,;:–—-]+\S*$", "", t[:n]) + "…"


def to_et(iso):
    t = datetime.datetime.fromisoformat(iso.replace("Z", "+00:00"))
    y = t.year
    mar = datetime.datetime(y, 3, 8, 7, tzinfo=datetime.timezone.utc)
    mar += datetime.timedelta(days=(6 - mar.weekday()) % 7)
    nov = datetime.datetime(y, 11, 1, 6, tzinfo=datetime.timezone.utc)
    nov += datetime.timedelta(days=(6 - nov.weekday()) % 7)
    return t + datetime.timedelta(hours=-4 if mar <= t < nov else -5)


def hm(iso):
    et = to_et(iso)
    return f"{et.hour % 12 or 12}:{et.minute:02d} {'AM' if et.hour < 12 else 'PM'} ET"


def long_date(d):
    return d.strftime("%A, %B ") + str(d.day) + d.strftime(", %Y")


def short_date(d):
    return d.strftime("%B ") + str(d.day) + d.strftime(", %Y")


def mln(v):
    if v is None:
        return "—"
    n = int(v)
    a = abs(n)
    s = f"{a / 1000:.2f}B" if a >= 1000 else f"{a:,}M"
    return ("−" if n < 0 else "+") + "$" + s


def shell():
    """HEAD / NAV / FOOTER of the site, taken from calendar.html so every page looks the same."""
    src = open(os.path.join(ROOT, "calendar.html"), encoding="utf-8").read()
    cut = lambda a, b: src[src.index(a):src.index(b) + len(b)]
    head = cut("  <!-- HEAD:START -->", "  <!-- HEAD:END -->")
    head = re.sub(r'\s*<link rel="canonical"[^>]*>', "", head)
    head = re.sub(r'\s*<meta (property|name)="(og|twitter):(url|title|description)"[^>]*>', "", head)
    nav = cut("  <!-- NAV:START -->", "  <!-- NAV:END -->").replace(' class="active" aria-current="page"', "")
    foot = cut("  <!-- FOOTER:START -->", "  <!-- FOOTER:END -->")
    return head, nav, foot


CSS = """  <style>
    .dwrap { max-width: 860px; margin: 0 auto; padding: 32px 24px 80px; }
    .dcrumb { font: 12px 'DM Mono', monospace; color: var(--gray); margin-bottom: 18px; }
    .dcrumb a { color: var(--gray); }
    .dcard { background: var(--bg2); border: 1px solid var(--border); border-radius: 14px; padding: 22px 24px; margin-bottom: 20px; }
    .dcard h2 { font-family: 'Bebas Neue', sans-serif; font-size: 26px; font-weight: 400; letter-spacing: .03em; }
    .dcard h2 small { font: 12px 'DM Mono', monospace; color: var(--gray); margin-left: 8px; letter-spacing: 0; }
    .dgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 14px 0 16px; }
    .dgrid div { background: var(--bg3); border: 1px solid var(--border); border-radius: 10px; padding: 12px; }
    .dgrid span { display: block; font: 11px 'DM Mono', monospace; color: var(--gray); text-transform: uppercase; letter-spacing: .08em; }
    .dgrid b { font: 600 20px 'DM Mono', monospace; }
    .pos { color: var(--green2); } .neg { color: var(--red2); }
    .dtext { font-size: 15px; line-height: 1.75; color: #d6d6d6; white-space: pre-line; }
    .dnav { display: flex; justify-content: space-between; gap: 12px; margin-top: 26px; font-size: 14px; flex-wrap: wrap; }
    .dnav a, .dlinks a { color: var(--red2); text-decoration: none; }
    .dlinks { font-size: 14px; color: var(--gray); line-height: 1.8; margin-top: 18px; }
    .rel { border-top: 1px solid var(--border); padding: 16px 0; }
    .rel:first-of-type { border-top: none; padding-top: 4px; }
    .rel h3 { font-family: 'Playfair Display', Georgia, serif; font-size: 18px; margin-bottom: 6px; }
    .rel time { font: 11px 'DM Mono', monospace; color: var(--gray2); }
    .dlist { columns: 2; column-gap: 32px; list-style: none; padding: 0; }
    .dlist li { padding: 6px 0; break-inside: avoid; font-size: 14px; }
    .dlist a { color: #d6d6d6; text-decoration: none; } .dlist a:hover { color: var(--red2); }
    .dnote { font-size: 12.5px; color: var(--gray2); line-height: 1.7; margin-top: 22px; }
    @media (max-width: 640px) { .dgrid { grid-template-columns: 1fr 1fr; } .dlist { columns: 1; } .dcard { padding: 18px; } }
  </style>
"""


def page(path, title, desc, h1, sub, body, ld=None):
    head, nav, foot = shell()
    url = f"{SITE}/{path}"
    out = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(clip(desc))}">
  <link rel="canonical" href="{url}">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(clip(desc))}">
  <meta name="twitter:title" content="{esc(title)}">
  <meta name="twitter:description" content="{esc(clip(desc))}">
{head}
  <link rel="stylesheet" href="/assets/fonts.css">
  <link rel="stylesheet" href="/assets/base.css">
{CSS}{('  <script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>' + chr(10)) if ld else ''}</head>
<body>
{nav}

  <main id="main">
    <div class="page-header">
      <h1 class="page-title">{h1}</h1>
      <div class="page-subtitle">{sub}</div>
    </div>
    <div class="dwrap">
{body}
    </div>
  </main>

{foot}
</body>
</html>
"""
    return out


def write(rel, text, changed):
    p = os.path.join(ROOT, rel)
    old = open(p, encoding="utf-8").read() if os.path.exists(p) else None
    if old != text:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w", encoding="utf-8").write(text)
        changed.append(rel)


def imbalance_days():
    rows = get("/api/imbalances?limit=200")
    days = {}
    for r in rows:
        d = to_et(r["created_at"]).date()
        days.setdefault(d, {})
        if r["type"] not in days[d]:  # newest of that type that day
            days[d][r["type"]] = r
    return days


def imbalance_pages(changed, days, eco_set):
    order = sorted(days)
    for i, d in enumerate(order):
        cards = []
        for typ, name in (("MOO", "Market on Open"), ("MOC", "Market on Close")):
            r = days[d].get(typ)
            if not r:
                continue
            cells = "".join(f'<div><span>{lbl}</span><b class="{"neg" if int(r.get(k) or 0) < 0 else "pos"}">{mln(r.get(k))}</b></div>'
                            for k, lbl in (("sp500", "S&amp;P 500"), ("nasdaq", "Nasdaq 100"), ("dow30", "Dow 30"), ("mag7", "Mag 7")))
            # the stored analysis starts with the same numbers as a list ("🔴 S&P 500: -$50m") — the grid already shows them
            text = "\n".join(l for l in str(r.get("claude_analysis") or "").split("\n") if not re.match(r"^\W*(S&P 500|Nasdaq 100|Nasdaq|Dow 30|Dow|Mag 7)\s*:", l.strip()) and "Imbalance —" not in l).strip()
            ana = f'<div class="dtext">{esc(text)}</div>' if text else ""
            cards.append(f'      <section class="dcard"><h2>{typ} imbalance<small>{name} · {hm(r["created_at"])}</small></h2><div class="dgrid">{cells}</div>{ana}</section>')
        if not cards:
            continue
        prev = f'<a href="/data/imbalance/{order[i - 1]}.html">← {short_date(order[i - 1])}</a>' if i > 0 else "<span></span>"
        nxt = f'<a href="/data/imbalance/{order[i + 1]}.html">{short_date(order[i + 1])} →</a>' if i + 1 < len(order) else '<a href="/moo-moc.html">Live imbalances →</a>'
        m = days[d].get("MOC") or days[d].get("MOO")
        title = f"MOO & MOC Imbalance — {short_date(d)} (S&P 500, Nasdaq 100, Dow, Mag 7)"
        desc = f"Market-on-open and market-on-close order imbalances for {short_date(d)}: S&P 500 {mln(m.get('sp500'))}, Nasdaq 100 {mln(m.get('nasdaq'))}, Mag 7 {mln(m.get('mag7'))} ({m['type']}), with a short analysis."
        body = (f'      <div class="dcrumb"><a href="/data/">Data archive</a> / Imbalances / {d}</div>\n' + "\n".join(cards) +
                f'\n      <div class="dnav">{prev}{nxt}</div>\n      <p class="dlinks">See the <a href="/moo-moc.html">live MOO/MOC imbalances</a>' + (f', the <a href="/data/us-economic/{d}.html">US economic data of {short_date(d)}</a>' if d in eco_set else '') + f' and get every imbalance the moment it is out on <a href="https://t.me/FastestNewsFeed" target="_blank" rel="noopener">Telegram</a>.</p>\n'
                '      <p class="dnote">Imbalance = net difference between buy and sell orders queued for the opening or closing auction; positive means more buy orders. News and data only — not financial advice.</p>')
        ld = {"@context": "https://schema.org", "@type": "Dataset", "name": title, "description": desc, "url": f"{SITE}/data/imbalance/{d}.html",
              "temporalCoverage": str(d), "creator": {"@type": "Organization", "name": "InstantNews", "url": SITE}, "isAccessibleForFree": True}
        write(f"data/imbalance/{d}.html", page(f"data/imbalance/{d}.html", title, desc, f'MOO &amp; MOC <span>Imbalance</span>', f"{long_date(d)} — order imbalances at the US open and close", body, ld), changed)
    return order


def economic_days():
    rows = []
    before = 2147483647
    for _ in range(5):
        page_ = get(f"/api/news?kind=economic&limit=100&before={before}")
        rows += page_
        if len(page_) < 100:
            break
        before = page_[-1]["id"]
    days = {}
    for r in rows:
        days.setdefault(to_et(r["created_at"]).date(), []).append(r)
    return days


def economic_pages(changed, days, imb_set):
    order = sorted(days)
    for i, d in enumerate(order):
        rel = sorted(days[d], key=lambda r: r["created_at"])
        names, items = [], []
        for r in rel:
            h = re.sub(r"^[^A-Za-z0-9$]+", "", r["headline"]).strip()
            m = re.match(r"^(.+?)\s+Actual\s+(\S+)\s*\((.*)\)\s*$", h)  # "US CPI YoY Actual 2.9% (Forecast 3.0%, Previous 3.0%)"
            if m:
                name = m.group(1).strip()
                vals = [f"Actual {m.group(2)}"] + [v.strip() for v in m.group(3).split(",") if v.strip() and not re.match(r"^\w+ -$", v.strip())]
                text = " · ".join(vals)
            else:
                name, text = (h, "") if len(h) <= 90 else ("Statement", h)
            if r.get("content"):
                text = (text + "\n" if text else "") + r["content"]
            if name not in names and name != "Statement":
                names.append(name)
            items.append(f'        <div class="rel"><h3>{esc(name)}</h3><time>{hm(r["created_at"])}</time>' + (f'<div class="dtext">{esc(text)}</div>' if text else "") + "</div>")
        items = "\n".join(items)
        key = re.compile(r"Interest Rate|Funds Rate|CPI|Nonfarm|Payrolls|GDP|PCE|Retail Sales|Unemployment|ISM|PPI|JOLTS|Jobless|Consumer Confidence|Sentiment", re.I)
        names = sorted(names, key=lambda n: 0 if key.search(n) else 1)
        prev = f'<a href="/data/us-economic/{order[i - 1]}.html">← {short_date(order[i - 1])}</a>' if i > 0 else "<span></span>"
        nxt = f'<a href="/data/us-economic/{order[i + 1]}.html">{short_date(order[i + 1])} →</a>' if i + 1 < len(order) else '<a href="/calendar.html">Live calendar →</a>'
        top = ", ".join(names[:3])
        title = f"US Economic Data — {short_date(d)}: {top}" if top else f"US Economic Data — {short_date(d)}"
        title = title if len(title) <= 110 else title[:107].rsplit(",", 1)[0] + " …"
        desc = f"US economic releases on {short_date(d)} — actual vs forecast and previous: {', '.join(names[:6])}."
        body = (f'      <div class="dcrumb"><a href="/data/">Data archive</a> / US economic data / {d}</div>\n      <section class="dcard">\n{items}\n      </section>\n'
                f'      <div class="dnav">{prev}{nxt}</div>\n      <p class="dlinks">See the <a href="/calendar.html">live economic calendar</a>' + (f', the <a href="/data/imbalance/{d}.html">MOO/MOC imbalances of {short_date(d)}</a>' if d in imb_set else '') + f' and get every release the second it is out on <a href="https://t.me/FastestNewsFeed" target="_blank" rel="noopener">Telegram</a>.</p>\n'
                '      <p class="dnote">Times are New York time (ET). News and data only — not financial advice.</p>')
        write(f"data/us-economic/{d}.html", page(f"data/us-economic/{d}.html", title, desc, 'US Economic <span>Data</span>', f"{long_date(d)} — actual vs forecast", body), changed)
    return order


def main():
    changed = []
    imb_days, eco_days = imbalance_days(), economic_days()
    imb = imbalance_pages(changed, imb_days, set(eco_days))
    eco = economic_pages(changed, eco_days, set(imb_days))
    # archive page
    li = lambda kind, ds, label: "\n".join(f'          <li><a href="/data/{kind}/{d}.html">{label} — {short_date(d)}</a></li>' for d in sorted(ds, reverse=True))
    body = ('      <section class="dcard"><h2>MOO &amp; MOC imbalances</h2>\n        <ul class="dlist">\n' + li("imbalance", imb, "Imbalances") + '\n        </ul></section>\n'
            '      <section class="dcard"><h2>US economic data</h2>\n        <ul class="dlist">\n' + li("us-economic", eco, "US data") + '\n        </ul></section>\n'
            '      <p class="dlinks">Live: <a href="/moo-moc.html">MOO/MOC imbalances</a> · <a href="/calendar.html">economic calendar</a> · <a href="/news.html">breaking news</a></p>')
    write("data/index.html", page("data/", "Market Data Archive — MOO/MOC Imbalances & US Economic Data by Day — InstantNews",
                                  "Every trading day's MOO and MOC order imbalances and US economic releases (actual vs forecast) in one archive.",
                                  'Data <span>Archive</span>', "Imbalances and US economic releases, day by day", body), changed)
    # sitemap
    sp = os.path.join(ROOT, "sitemap.xml")
    sm = open(sp, encoding="utf-8").read()

    urls = [f"  <url><loc>{SITE}/data/</loc><changefreq>daily</changefreq><priority>0.6</priority></url>"]
    urls += [f"  <url><loc>{SITE}/data/imbalance/{d}.html</loc><lastmod>{d}</lastmod><priority>0.5</priority></url>" for d in imb]
    urls += [f"  <url><loc>{SITE}/data/us-economic/{d}.html</loc><lastmod>{d}</lastmod><priority>0.5</priority></url>" for d in eco]
    block = "<!-- DATA:START -->\n" + "\n".join(urls) + "\n  <!-- DATA:END -->"
    sm2 = re.sub(r"<!-- DATA:START -->.*?<!-- DATA:END -->", lambda m: block, sm, count=1, flags=re.S) if "<!-- DATA:START -->" in sm else sm.replace("</urlset>", "  " + block + "\n</urlset>")
    if sm2 != open(sp, encoding="utf-8").read():
        open(sp, "w", encoding="utf-8").write(sm2)
        changed.append("sitemap.xml")
    print(f"{len(imb)} imbalance days, {len(eco)} economic days, changed: {len(changed)} files")


if __name__ == "__main__":
    sys.exit(main())
