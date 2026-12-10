#!/usr/bin/env python3
"""Builds a static, indexable page for every news article: /articles/<slug>.html

The bot writes 3–4 articles a day into its database (API /api/articles). Search engines and link previews
should get the full text without running JavaScript, so this script (GitHub Actions, every 15 minutes)
renders each article into its own page from the template article.html, puts the newest ones into the
articles.html list, and keeps the article URLs in sitemap.xml. Pages only change when the article changed.
"""
import html, json, os, re, sys, urllib.request, datetime

API = os.environ.get("API", "https://bot-production-77f512be.up.railway.app")
SITE = "https://instantnews24.net"
SHARE = "https://n.instantnews24.net"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAT = {"markets": "Markets", "fed": "Central Banks", "geopolitics": "Geopolitics", "energy": "Energy", "crypto": "Crypto", "other": "News"}
esc = lambda s: html.escape(str(s or ""), quote=True)


def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": "instantnews-articles/1", "Origin": SITE})
    j = json.load(urllib.request.urlopen(req, timeout=40))
    if not j.get("success"):
        raise RuntimeError(j)
    return j["data"]


def when_et(iso):
    t = datetime.datetime.fromisoformat(iso.replace("Z", "+00:00"))
    # US Eastern: UTC-5 in winter, UTC-4 from the 2nd Sunday of March to the 1st Sunday of November
    y = t.year
    mar = datetime.datetime(y, 3, 8, 7, tzinfo=datetime.timezone.utc)
    mar += datetime.timedelta(days=(6 - mar.weekday()) % 7)
    nov = datetime.datetime(y, 11, 1, 6, tzinfo=datetime.timezone.utc)
    nov += datetime.timedelta(days=(6 - nov.weekday()) % 7)
    et = t + datetime.timedelta(hours=-4 if mar <= t < nov else -5)
    h = et.hour % 12 or 12
    return et.strftime("%B ") + str(et.day) + et.strftime(", %Y at ") + f"{h}:{et.minute:02d} " + ("AM" if et.hour < 12 else "PM") + " ET"


def para(t):
    return re.sub(r"\s*\[\[([\d,]+)\]\]", lambda m: "<sup>" + "".join(f'<a href="#src-{n}" aria-label="Source {n}">[{n}]</a>' for n in m.group(1).split(",")) + "</sup>", esc(t))


def host(u):
    m = re.match(r"https?://(?:www\.)?([^/]+)", u or "")
    return m.group(1) if m else ""


def render(tpl, a):
    url = f"{SITE}/articles/{a['slug']}.html"
    img = a.get("image_url") or f"{SHARE}/og/a{a['id']}.png"
    title, dek = a["title"], a.get("dek") or a["title"]
    s = tpl
    s = re.sub(r"<title>.*?</title>", f"<title>{esc(title)} — InstantNews</title>", s, 1, re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(dek)}">', s, 1)
    s = re.sub(r"\s*<!-- loader for fresh articles[^\n]*\n\s*<meta name=\"robots\" content=\"noindex, follow\">", "", s, 1)
    s = s.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">')
    s = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">\n  <link rel="canonical" href="{url}">', s, 1)
    for k in ("og:title", "twitter:title"):
        s = re.sub(rf'<meta (property|name)="{k}" content="[^"]*">', lambda m: f'<meta {m.group(1)}="{k}" content="{esc(title)}">', s, 1)
    for k in ("og:description", "twitter:description"):
        s = re.sub(rf'<meta (property|name)="{k}" content="[^"]*">', lambda m: f'<meta {m.group(1)}="{k}" content="{esc(dek)}">', s, 1)
    for k in ("og:image", "twitter:image"):
        s = re.sub(rf'<meta (property|name)="{k}" content="[^"]*">', lambda m: f'<meta {m.group(1)}="{k}" content="{esc(img)}">', s, 1)
    if not a.get("image_url"):
        pass  # our title card is 1200x630 like the og:image size in the template
    else:
        s = re.sub(r'\s*<meta property="og:image:width" content="1200">\s*<meta property="og:image:height" content="630">', "", s, 1)
    ld = {"@context": "https://schema.org", "@type": "NewsArticle", "headline": title, "description": dek, "image": [img],
          "datePublished": a["created_at"], "dateModified": a["created_at"], "mainEntityOfPage": url,
          "author": {"@type": "Organization", "name": "InstantNews", "url": SITE},
          "publisher": {"@type": "Organization", "name": "InstantNews", "logo": {"@type": "ImageObject", "url": f"{SITE}/apple-touch-icon.png"}}}
    s = s.replace("</head>", f'  <meta property="article:published_time" content="{esc(a["created_at"])}">\n  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n</head>', 1)
    # the article itself, already in the page
    tick = "".join(f"<span>{esc(t)}</span>" for t in re.split(r"[,\s]+", a.get("tickers") or "") if t)
    cap = ""
    if a.get("image_url"):
        lic = f'<a href="{esc(a.get("image_license_url"))}" target="_blank" rel="noopener">{esc(a.get("image_license"))}</a>' if a.get("image_license_url") else esc(a.get("image_license"))
        cap = f'Illustrative photo: {esc(a.get("image_credit") or "Unknown author")} / <a href="{esc(a.get("image_page"))}" target="_blank" rel="noopener">Wikimedia Commons</a>, {lic}'
    src = a.get("sources") or []
    s = s.replace('<article class="art" id="art" aria-busy="true">', '<article class="art" id="art">')
    s = s.replace('<span class="art-cat" id="a-cat">News</span><span id="a-time"></span>',
                  f'<span class="art-cat" id="a-cat">{esc(CAT.get(a.get("category"), "News"))}</span><span id="a-time"><time datetime="{esc(a["created_at"])}">{esc(when_et(a["created_at"]))}</time></span>')
    s = re.sub(r'<h1 class="art-title" id="a-title">.*?</h1>', f'<h1 class="art-title" id="a-title">{esc(title)}</h1>', s, 1, re.S)
    s = s.replace('<p class="art-dek" id="a-dek"></p>', f'<p class="art-dek" id="a-dek">{esc(a.get("dek"))}</p>')
    s = s.replace('<div class="art-tickers" id="a-tickers"></div>', f'<div class="art-tickers" id="a-tickers">{tick}</div>')
    s = s.replace('<figure class="art-fig" id="a-fig" hidden>', '<figure class="art-fig" id="a-fig">')
    s = s.replace('<img id="a-img" alt="" width="1280" height="720">', f'<img id="a-img" src="{esc(img)}" alt="{esc(("Illustration: " if a.get("image_url") else "") + title)}" width="1200" height="630">')
    s = s.replace('<figcaption id="a-cap"></figcaption>', f'<figcaption id="a-cap">{cap}</figcaption>')
    s = re.sub(r'<div class="art-body" id="a-body">.*?</div>', '<div class="art-body" id="a-body">' + "".join(f"<p>{para(p)}</p>" for p in a.get("body") or []) + "</div>", s, 1, re.S)
    if src:
        s = s.replace('<section class="art-sources" id="a-sources" hidden>', '<section class="art-sources" id="a-sources">')
        s = s.replace('<ol id="a-src"></ol>', '<ol id="a-src">' + "".join(f'<li id="src-{i + 1}"><a href="{esc(x["url"])}" target="_blank" rel="noopener nofollow">{esc(x["title"])}</a> <small>{esc(host(x["url"]))}</small></li>' for i, x in enumerate(src)) + "</ol>")
    data = {k: a.get(k) for k in ("id", "slug", "title", "created_at")}
    s = s.replace("  <script>\n    const SHARE", '  <script type="application/json" id="article-data">' + json.dumps(data, ensure_ascii=False).replace("</", "<\\/") + "</script>\n  <script>\n    const SHARE", 1)
    return s


def card(a, lead):
    img = a.get("image_url") or f"{SHARE}/og/a{a['id']}.png"
    dek = f'<p>{esc(a.get("dek"))}</p>' if a.get("dek") else ""
    return (f'<a class="card{" lead" if lead else ""}" href="/articles/{esc(a["slug"])}.html"><img src="{esc(img)}" alt="" loading="{"eager" if lead else "lazy"}">'
            f'<span class="card-in"><span class="card-meta"><span class="c">{esc(CAT.get(a.get("category"), "News"))}</span><span>{esc(when_et(a["created_at"]).split(" at ")[0])}</span></span>'
            f'<b>{esc(a["title"])}</b>{dek}</span></a>')


def write_if_changed(path, text):
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old != text:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, "w", encoding="utf-8").write(text)
        return True
    return False


def main():
    tpl = open(os.path.join(ROOT, "article.html"), encoding="utf-8").read()
    items, before = [], 2147483647
    while True:  # every article, newest first
        page = get(f"/api/articles?limit=200&before={before}")
        items += page
        if len(page) < 200:
            break
        before = page[-1]["id"]
    changed = []
    for i, it in enumerate(items):
        if i >= 40 and os.path.exists(os.path.join(ROOT, "articles", it["slug"] + ".html")):
            continue  # older pages are final
        a = get("/api/articles?s=" + it["slug"])[0]
        if write_if_changed(os.path.join(ROOT, "articles", a["slug"] + ".html"), render(tpl, a)):
            changed.append(a["slug"])
    # list page: the newest 12 already in the HTML (the page's script loads more)
    lp = os.path.join(ROOT, "articles.html")
    lst = open(lp, encoding="utf-8").read()
    cards = "".join(card(a, i == 0) for i, a in enumerate(items[:12])) or '<div class="empty">Loading…</div>'
    lst2 = re.sub(r"<!-- LIST:START -->.*?<!-- LIST:END -->", lambda m: f"<!-- LIST:START -->{cards}<!-- LIST:END -->", lst, 1, re.S)
    if write_if_changed(lp, lst2):
        changed.append("articles.html")
    # sitemap: the list page and every article
    sp = os.path.join(ROOT, "sitemap.xml")
    sm = open(sp, encoding="utf-8").read()

    urls = [f'  <url><loc>{SITE}/articles.html</loc><changefreq>hourly</changefreq><priority>0.9</priority></url>']
    urls += [f'  <url><loc>{SITE}/articles/{a["slug"]}.html</loc><lastmod>{a["created_at"][:10]}</lastmod><priority>0.7</priority></url>' for a in items]
    block = "<!-- ARTICLES:START -->\n" + "\n".join(urls) + "\n  <!-- ARTICLES:END -->"
    # replace the block where it is (the data builder keeps its own block in the same file), else add it at the end
    sm = re.sub(r"<!-- ARTICLES:START -->.*?<!-- ARTICLES:END -->", lambda m: block, sm, count=1, flags=re.S) if "<!-- ARTICLES:START -->" in sm else sm.replace("</urlset>", "  " + block + "\n</urlset>")
    if write_if_changed(sp, sm):
        changed.append("sitemap.xml")
    print(f"{len(items)} articles, changed: {', '.join(changed) or 'nothing'}")


if __name__ == "__main__":
    sys.exit(main())
