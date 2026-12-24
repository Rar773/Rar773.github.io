#!/usr/bin/env python3
"""Earnings calendar (16 Dec 2026): /earnings.html — big US companies (worth $10B+) reporting in the next two weeks,
with the EPS estimate before the report and the actual EPS / revenue with beat or miss once our earnings post is out.
Data: the bot's /api/earnings (Nasdaq calendar + our own earnings posts). The page is pre-rendered here, so search
engines see the table, and the same render runs in the browser every few minutes for live results.
Run by GitHub Actions together with the other builders.
"""
import json, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_data as bd

SITE, ROOT, esc = bd.SITE, bd.ROOT, bd.esc
SHARE = "https://n.instantnews24.net"
TIME = {"bmo": ("Before the open", "bmo"), "amc": ("After the close", "amc"), "tbd": ("Time not confirmed", "tbd")}

CSS = """  <style>
    .er-day { font: 12px 'DM Mono', monospace; color: var(--red); letter-spacing: .12em; text-transform: uppercase; margin: 30px 0 12px; display: flex; align-items: center; gap: 10px; }
    .er-day::after { content: ''; flex: 1; height: 1px; background: var(--border); }
    .er-day.today { color: var(--white); }
    .er-list { display: grid; gap: 10px; }
    .er { display: grid; grid-template-columns: 92px 1fr auto; gap: 6px 16px; align-items: center; background: var(--bg2); border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px; }
    .er.done { border-color: rgba(255,255,255,.14); }
    .er-sym { font: 600 18px 'DM Mono', monospace; color: var(--white); text-decoration: none; }
    a.er-sym:hover { color: var(--red2); }
    .er-name { font-size: 14px; color: #d6d6d6; line-height: 1.4; }
    .er-name small { display: block; font-size: 12px; color: var(--gray); margin-top: 2px; }
    .er-est { text-align: right; font: 13px 'DM Mono', monospace; color: var(--gray); white-space: nowrap; }
    .er-est b { display: block; color: var(--white); font-size: 15px; font-weight: 500; }
    .er-res { grid-column: 2 / -1; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font: 13px 'DM Mono', monospace; }
    .er-chip { border: 1px solid var(--border); border-radius: 100px; padding: 4px 10px; color: #ccc; white-space: nowrap; }
    .er-chip.beat { color: var(--green2); border-color: rgba(34,197,94,.35); }
    .er-chip.miss { color: var(--red2); border-color: rgba(255,45,45,.35); }
    .er-res a { color: var(--red2); text-decoration: none; font-family: 'DM Sans', sans-serif; font-size: 13px; }
    .er-tag { display: inline-block; font: 10px 'DM Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--gray); border: 1px solid var(--border); border-radius: 100px; padding: 2px 8px; margin-left: 6px; vertical-align: 2px; }
    .er-tag.bmo { color: var(--amber); border-color: rgba(255,184,0,.3); } .er-tag.amc { color: #8ab4ff; border-color: rgba(138,180,255,.3); }
    .er-cta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; background: var(--bg2); border: 1px solid var(--border); border-radius: 14px; padding: 16px 20px; margin: 6px 0 8px; }
    .er-cta p { margin: 0; font-size: 14px; color: #d6d6d6; line-height: 1.6; }
    .er-cta a.btn { display: inline-block; padding: 10px 16px; border-radius: 10px; background: #229ed9; color: #fff; font-weight: 700; text-decoration: none; white-space: nowrap; }
    .er-empty { color: var(--gray); font-size: 14px; padding: 14px 0; }
    .faq { margin-top: 40px; } .faq h2 { font-family: 'Bebas Neue', sans-serif; font-size: 30px; font-weight: 400; letter-spacing: .03em; margin-bottom: 8px; }
    .faq details { border-bottom: 1px solid var(--border); padding: 16px 0; }
    .faq summary { cursor: pointer; font-weight: 500; font-size: 15px; list-style: none; display: flex; justify-content: space-between; gap: 12px; }
    .faq summary::after { content: '+'; color: var(--red); font-family: 'DM Mono', monospace; }
    .faq details[open] summary::after { content: '−'; }
    .faq p { color: #aaa; font-size: 14px; line-height: 1.8; margin-top: 10px; }
    @media (max-width: 640px) {
      .er { grid-template-columns: 70px 1fr; padding: 12px 14px; }
      .er-est { grid-column: 2; text-align: left; }
      .er-est b { display: inline; margin-right: 6px; }
      .er-res { grid-column: 1 / -1; }
      .er-sym { font-size: 16px; }
    }
  </style>
"""

FAQ = [
    ("Which companies are on the calendar?", "US-listed companies worth $10 billion or more — the reports that usually move the stock, its sector or the whole index. Smaller companies are left out to keep the list useful."),
    ("Where do the dates and estimates come from?", "Report dates and the consensus EPS estimate come from the Nasdaq earnings calendar. The actual numbers come from our own live feed — the same earnings posts we publish on Telegram and X seconds after a company reports."),
    ("What do beat and miss mean?", "Beat means the reported figure came in above the analysts' estimate, miss means below. The stock does not always move the same way — guidance and the details of the report often matter more."),
    ("What does “Stock +3.1% · after hours” mean?", "It is how the share price has moved since the last regular close before the report: in after-hours or pre-market trading right after the numbers, during the first trading day, or at the close of that first day."),
    ("What do “Before the open” and “After the close” mean?", "US companies report either before the stock market opens (9:30 a.m. New York time) or after it closes (4:00 p.m.). Most big reactions happen in pre-market or after-hours trading right after the report."),
    ("How do I get earnings results instantly?", "Follow @FastestNewsFeed on Telegram for every big report, or send /follow earnings (or /follow NVDA for one company) to our Telegram bot to get them as a private message."),
]


def fmt_cap(v):
    v = float(v or 0)
    return f"${v / 1e12:.2f}T" if v >= 1e12 else f"${v / 1e9:.0f}B"


def day_label(ymd, today):
    d = datetime.date.fromisoformat(ymd)
    base = d.strftime("%A, %B ") + str(d.day)
    return ("Today · " if ymd == today else "Tomorrow · " if d == datetime.date.fromisoformat(today) + datetime.timedelta(days=1) else "") + base


def chip(kind, r):
    if not r:
        return ""
    arrow = {"beat": "▲ beat", "miss": "▼ miss", "inline": "= in line"}[r["beat"]]
    return f'<span class="er-chip {r["beat"]}">{kind} {esc(r["actual"])} vs {esc(r["est"])} · {arrow}</span>'


def row(e, pages, today):
    sym = e["symbol"]
    sym_html = f'<a class="er-sym" href="/ticker/{sym}.html">{sym}</a>' if sym in pages else f'<span class="er-sym">{sym}</span>'
    label, cls = TIME[e.get("time") or "tbd"]
    res = e.get("result")
    eps = (res or {}).get("eps")
    est, est_lab = (eps["actual"], "EPS reported") if eps else (e.get("epsForecast") or "—", "EPS estimate")
    tag = f'<span class="er-tag {cls}">{label}</span>' if e["date"] >= today else ""
    out = (f'        <div class="er{" done" if res or e.get("move") else ""}">{sym_html}<div class="er-name">{esc(e["name"])}{tag}'
           f'<small>Market cap {fmt_cap(e.get("marketCap"))}</small></div><div class="er-est"><b>{esc(est)}</b>{est_lab}</div>')
    mv = e.get("move")
    mv_html = (f'<span class="er-chip {"beat" if mv["pct"] > 0 else "miss"}">Stock {"+" if mv["pct"] > 0 else "−"}{abs(mv["pct"]):.1f}% · {esc(mv["label"])}</span>' if mv else "")
    if res or mv:
        out += (f'<div class="er-res">{mv_html}' + (f'{chip("EPS", res.get("eps"))}{chip("Revenue", res.get("rev"))}'
                f'<a href="{SHARE}/n/{res["id"]}">Full results →</a>' if res else "") + '</div>')
    return out + "</div>"


def render(rows, pages, today):
    up = [e for e in rows if e["date"] >= today]
    past = [e for e in rows if e["date"] < today]
    html, day = [], None
    for e in up:
        if e["date"] != day:
            if day is not None:
                html.append("      </div>")
            day = e["date"]
            html.append(f'      <div class="er-day{" today" if day == today else ""}">{esc(day_label(day, today))}</div>\n      <div class="er-list">')
        html.append(row(e, pages, today))
    if day is not None:
        html.append("      </div>")
    else:
        html.append('      <div class="er-empty">No big US companies are scheduled to report in the next two weeks.</div>')
    if past:
        html.append('      <div class="er-day">Reported in the last days</div>\n      <div class="er-list">')
        html += [row(e, pages, today) for e in sorted(past, key=lambda x: (x["date"], x.get("marketCap", 0)), reverse=True)]
        html.append("      </div>")
    return "\n".join(html)


JS = r"""  <script>
    // live: same render as tools/build_earnings.py, refreshed every 3 minutes (results appear seconds after our earnings post)
    (function () {
      const PAGES = new Set(__PAGES__), SHARE = 'https://n.instantnews24.net';
      const TIME = { bmo: ['Before the open', 'bmo'], amc: ['After the close', 'amc'], tbd: ['Time not confirmed', 'tbd'] };
      const cap = v => v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : '$' + Math.round(v / 1e9) + 'B';
      const etToday = () => new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/^(\d+)\/(\d+)\/(\d+).*$/, '$3-$1-$2');
      const dayLabel = (ymd, today) => { const d = new Date(ymd + 'T12:00:00Z'), t = new Date(today + 'T12:00:00Z');
        const base = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
        return (ymd === today ? 'Today · ' : (d - t === 864e5 ? 'Tomorrow · ' : '')) + base; };
      const chip = (k, r) => r ? '<span class="er-chip ' + r.beat + '">' + k + ' ' + esc(r.actual) + ' vs ' + esc(r.est) + ' · ' + ({ beat: '▲ beat', miss: '▼ miss', inline: '= in line' })[r.beat] + '</span>' : '';
      function row(e) {
        const s = e.symbol, [lab, cls] = TIME[e.time] || TIME.tbd, r = e.result, eps = r && r.eps, up = e.date >= etToday();
        return '<div class="er' + (r || e.move ? ' done' : '') + '">' + (PAGES.has(s) ? '<a class="er-sym" href="/ticker/' + s + '.html">' + s + '</a>' : '<span class="er-sym">' + s + '</span>') +
          '<div class="er-name">' + esc(e.name) + (up ? '<span class="er-tag ' + cls + '">' + lab + '</span>' : '') + '<small>Market cap ' + cap(e.marketCap || 0) + '</small></div>' +
          '<div class="er-est"><b>' + esc(eps ? eps.actual : (e.epsForecast || '—')) + '</b>' + (eps ? 'EPS reported' : 'EPS estimate') + '</div>' +
          (r || e.move ? '<div class="er-res">' + (e.move ? '<span class="er-chip ' + (e.move.pct > 0 ? 'beat' : 'miss') + '">Stock ' + (e.move.pct > 0 ? '+' : '−') + Math.abs(e.move.pct).toFixed(1) + '% · ' + esc(e.move.label) + '</span>' : '') +
            (r ? chip('EPS', r.eps) + chip('Revenue', r.rev) + '<a href="' + SHARE + '/n/' + r.id + '">Full results →</a>' : '') + '</div>' : '') + '</div>';
      }
      function render(rows) {
        const today = etToday(), up = rows.filter(e => e.date >= today), past = rows.filter(e => e.date < today);
        let html = '', day = null;
        up.forEach(e => { if (e.date !== day) { if (day) html += '</div>'; day = e.date; html += '<div class="er-day' + (day === today ? ' today' : '') + '">' + esc(dayLabel(day, today)) + '</div><div class="er-list">'; } html += row(e); });
        if (day) html += '</div>'; else html += '<div class="er-empty">No big US companies are scheduled to report in the next two weeks.</div>';
        if (past.length) html += '<div class="er-day">Reported in the last days</div><div class="er-list">' + past.sort((a, b) => a.date === b.date ? (b.marketCap || 0) - (a.marketCap || 0) : (a.date < b.date ? 1 : -1)).map(row).join('') + '</div>';
        const el = document.getElementById('er'); el.innerHTML = html; el.dataset.built = today;
      }
      // 19 Dec: when our data source is down and this page was built on an earlier day, say so instead of showing old days as "today"
      const stale = () => { const el = document.getElementById('er'); if (el.dataset.built && el.dataset.built < etToday()) el.innerHTML = '<div class="er-empty">The calendar is being updated — please check back in a few minutes.</div>'; };
      async function load() { try { const rows = await api('/api/earnings?days=14'); if (rows && rows.length) render(rows); else stale(); } catch (e) { stale(); } }
      load(); setInterval(() => { if (!document.hidden) load(); }, 180000);
    })();
  </script>
"""


def main():
    rows = bd.get("/api/earnings?days=14")
    if not rows:
        print("earnings.html: API returned no rows — page left as it is")
        return
    pages = sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, "ticker")) if re.fullmatch(r"[A-Z]{1,5}\.html", f))
    today = bd.to_et(datetime.datetime.now(datetime.timezone.utc).isoformat()).date().isoformat()
    names = [e["symbol"] for e in rows if e["date"] >= today][:6]
    desc = ("Earnings calendar for big US companies: who reports this week, EPS estimates, and actual results with beat or miss the moment they are out."
            + (f" Next up: {', '.join(names)}." if names else ""))
    body = (
        '      <div class="er-cta"><p>📲 Get every big earnings report the second it is out — on Telegram, free.</p>'
        '<a class="btn" href="https://t.me/InstantNewsLiveBot?start=follow_earnings" target="_blank" rel="noopener">Earnings alerts on Telegram</a></div>\n'
        f'      <div id="er" data-built="{today}">\n{render(rows, set(pages), today)}\n      </div>\n'
        '      <p class="dlinks">Also live: <a href="/calendar.html">US economic calendar</a> · <a href="/news.html">breaking news</a> · <a href="/ticker/">news by ticker</a> · '
        'Ask our Telegram bot <a href="https://t.me/InstantNewsLiveBot" target="_blank" rel="noopener">/why NVDA</a> to see why a stock is moving.</p>\n'
        '      <p class="dnote">Report dates and EPS estimates: Nasdaq earnings calendar. Results: our live earnings posts. Dates can change — companies sometimes move their report. News and information only, not financial advice.</p>\n'
        '      <section class="faq" aria-labelledby="faq-h">\n        <h2 id="faq-h">Questions &amp; answers</h2>\n'
        + "\n".join(f"        <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in FAQ)
        + "\n      </section>\n" + CSS + JS.replace("__PAGES__", json.dumps(pages))
    )
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}
    html = bd.page("earnings.html", "Earnings Calendar This Week — Estimates & Results | InstantNews", desc,
                   "Earnings <span>Calendar</span>",
                   "Big US companies reporting in the next two weeks — the EPS estimate before, and the actual numbers with beat or miss the moment they are out.",
                   body, ld)
    html = html.replace('<li><a href="/earnings.html">Earnings</a></li>', '<li><a href="/earnings.html" class="active" aria-current="page">Earnings</a></li>')
    changed = []
    bd.write("earnings.html", html, changed)
    print("earnings.html", "updated" if changed else "unchanged", len(rows), "rows")


if __name__ == "__main__":
    main()
