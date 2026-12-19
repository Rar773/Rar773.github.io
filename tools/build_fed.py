#!/usr/bin/env python3
"""Fed Watch (19 Dec 2026): /fed.html — the next Fed rate decision with a countdown, the meeting calendar, Fed speakers and
events from the economic calendar, and what Fed officials said lately, each headline marked hawkish / dovish / neutral.
Data: the bot's /api/fed (meeting dates from the Fed's own schedule, events from the calendar feed, tone from our headlines).
The page is pre-rendered here for search engines and refreshed in the browser every few minutes.
"""
import datetime, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_data as bd

SITE, ROOT, esc = bd.SITE, bd.ROOT, bd.esc
SHARE = "https://n.instantnews24.net"

CSS = """  <style>
    .fd-next { background: linear-gradient(135deg, rgba(255,45,45,.12), rgba(255,45,45,.02)); border: 1px solid rgba(255,45,45,.35); border-radius: 16px; padding: 24px; margin-bottom: 20px; }
    .fd-next .lab { font: 12px 'DM Mono', monospace; letter-spacing: .12em; text-transform: uppercase; color: var(--red2); }
    .fd-next .date { font-family: 'Bebas Neue', sans-serif; font-size: 40px; letter-spacing: .03em; line-height: 1.1; margin: 6px 0; }
    .fd-next .sub { color: #d6d6d6; font-size: 14px; line-height: 1.6; }
    .fd-cd { display: flex; gap: 10px; margin-top: 16px; }
    .fd-cd div { background: var(--bg2); border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; min-width: 70px; text-align: center; }
    .fd-cd b { display: block; font: 600 24px 'DM Mono', monospace; color: var(--white); }
    .fd-cd span { font: 10px 'DM Mono', monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--gray); }
    .fd-list { list-style: none; margin: 12px 0 0; padding: 0; }
    .fd-list li { display: flex; gap: 14px; align-items: baseline; padding: 10px 0; border-top: 1px solid var(--border); font-size: 14px; line-height: 1.5; }
    .fd-list li:first-child { border-top: 0; }
    .fd-when { font: 12px 'DM Mono', monospace; color: var(--gray); min-width: 150px; }
    .fd-list small { color: var(--gray); }
    .fd-tally { display: flex; height: 12px; border-radius: 100px; overflow: hidden; background: var(--bg3); margin: 14px 0 8px; }
    .fd-tally i { display: block; height: 100%; } .fd-tally .h { background: var(--red); } .fd-tally .n { background: #555; } .fd-tally .d { background: var(--green); }
    .fd-legend { display: flex; flex-wrap: wrap; gap: 16px; font: 12px 'DM Mono', monospace; color: var(--gray); }
    .fd-legend b { color: var(--white); }
    .fd-tone { font: 10px 'DM Mono', monospace; letter-spacing: .08em; text-transform: uppercase; border-radius: 100px; padding: 3px 9px; border: 1px solid var(--border); white-space: nowrap; min-width: 66px; text-align: center; }
    .fd-tone.hawkish { color: var(--red2); border-color: rgba(255,45,45,.4); } .fd-tone.dovish { color: var(--green2); border-color: rgba(34,197,94,.4); } .fd-tone.neutral { color: var(--gray); }
    .fd-st a { color: #e6e6e6; text-decoration: none; } .fd-st a:hover { color: var(--red2); }
    .fd-st time { display: block; font: 11px 'DM Mono', monospace; color: var(--gray); margin-top: 2px; }
    .fd-cta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; background: var(--bg2); border: 1px solid var(--border); border-radius: 14px; padding: 16px 20px; margin-bottom: 20px; }
    .fd-cta p { margin: 0; font-size: 14px; color: #d6d6d6; }
    .fd-cta a { display: inline-block; padding: 10px 16px; border-radius: 10px; background: #229ed9; color: #fff; font-weight: 700; text-decoration: none; white-space: nowrap; }
    .faq { margin-top: 40px; } .faq h2 { font-family: 'Bebas Neue', sans-serif; font-size: 30px; font-weight: 400; letter-spacing: .03em; margin-bottom: 8px; }
    .faq details { border-bottom: 1px solid var(--border); padding: 16px 0; }
    .faq summary { cursor: pointer; font-weight: 500; font-size: 15px; list-style: none; display: flex; justify-content: space-between; gap: 12px; }
    .faq summary::after { content: '+'; color: var(--red); font-family: 'DM Mono', monospace; }
    .faq details[open] summary::after { content: '−'; }
    .faq p { color: #aaa; font-size: 14px; line-height: 1.8; margin-top: 10px; }
    @media (max-width: 640px) { .fd-next .date { font-size: 30px; } .fd-list li { flex-direction: column; gap: 4px; } .fd-when { min-width: 0; } .fd-cd div { min-width: 0; flex: 1; padding: 10px 6px; } }
  </style>
"""

FAQ = [
    ("When is the next Fed meeting?", "The dates on this page come from the Federal Reserve's own meeting schedule. The rate decision is announced on the second day of each meeting, usually at 2:00 p.m. New York time, followed by the Chair's press conference at 2:30 p.m."),
    ("What do hawkish and dovish mean?", "Hawkish comments point to higher interest rates or tight policy for longer — usually a headwind for stocks and a tailwind for the dollar. Dovish comments point to lower rates or easier policy. Neutral means no clear lean."),
    ("How do you decide the tone?", "Each of our Fed headlines is read automatically and marked hawkish, dovish or neutral. It is a quick guide to how the conversation is leaning, not a forecast of what the Fed will do."),
    ("Why does it matter for markets?", "Interest-rate expectations move stocks, bonds, the dollar and crypto. A run of hawkish comments before a meeting often shifts those expectations before the decision itself."),
    ("How do I get Fed headlines instantly?", "Follow @FastestNewsFeed on Telegram, or send /follow fed to our Telegram bot to get every Fed and central-bank headline as a private message. Free."),
]


def long_date(ymd):
    d = datetime.date.fromisoformat(ymd)
    return d.strftime("%A, %B ") + str(d.day) + d.strftime(", %Y")


def span(m):
    a, b = datetime.date.fromisoformat(m["start"]), datetime.date.fromisoformat(m["end"])
    return f'{a.strftime("%b")} {a.day}–{b.day}, {b.year}' if a.month == b.month else f'{a.strftime("%b")} {a.day} – {b.strftime("%b")} {b.day}, {b.year}'


def render_meetings(ms):
    out = []
    for m in ms:
        note = "Rate decision on " + datetime.date.fromisoformat(m["end"]).strftime("%b ") + str(datetime.date.fromisoformat(m["end"]).day) if m["decision"] else "Strategy discussion — no rate decision scheduled"
        out.append(f'<li><span class="fd-when">{esc(span(m))}</span><span>{esc(note)}</span></li>')
    return "\n".join(out)


def render_events(evs):
    if not evs:
        return '<li><span>No Fed speeches or events on the calendar for the coming days.</span></li>'
    out = []
    for e in evs:
        et = bd.to_et(e["date"])
        when = et.strftime("%a, %b ") + str(et.day) + " · " + bd.hm(e["date"])
        out.append(f'<li><span class="fd-when">{esc(when)}</span><span>{esc(e["title"])}{" 🔴" if e.get("impact") == "High" else ""}</span></li>')
    return "\n".join(out)


def render_statements(st):
    if not st:
        return '<li><span>No Fed comments in our feed in the last days.</span></li>'
    out = []
    lean = [s for s in st if s["tone"] != "neutral"] or st  # neutral remarks (off-topic for rates) stay in the count only
    for s in lean[:20]:
        et = bd.to_et(s["created_at"])
        when = et.strftime("%b ") + str(et.day) + ", " + bd.hm(s["created_at"])
        out.append(f'<li class="fd-st"><span class="fd-tone {esc(s["tone"])}">{esc(s["tone"])}</span><span><a href="{SHARE}/n/{s["id"]}">{esc(s["headline"])}</a><time datetime="{esc(s["created_at"])}">{esc(when)}</time></span></li>')
    return "\n".join(out)


def render_tally(t):
    h, n, d = t.get("hawkish", 0), t.get("neutral", 0), t.get("dovish", 0)
    tot = max(1, h + n + d)
    return (f'<div class="fd-tally" role="img" aria-label="Last 7 days: {h} hawkish, {n} neutral, {d} dovish"><i class="h" style="width:{h * 100 / tot:.1f}%"></i><i class="n" style="width:{n * 100 / tot:.1f}%"></i><i class="d" style="width:{d * 100 / tot:.1f}%"></i></div>'
            f'<div class="fd-legend"><span>Hawkish <b>{h}</b></span><span>Neutral <b>{n}</b></span><span>Dovish <b>{d}</b></span><span>last 7 days</span></div>')


JS = r"""  <script>
    (function () {
      const SHARE = 'https://n.instantnews24.net';
      // 2:00 p.m. New York time on the decision day, as a real moment
      function nyTime(ymd, hm) { const guess = new Date(ymd + 'T' + hm + ':00-05:00'); const h = Number(guess.toLocaleTimeString('en-GB', { timeZone: 'America/New_York', hour: '2-digit' }).slice(0, 2)); return new Date(guess.getTime() - (h - Number(hm.slice(0, 2))) * 3600000); }
      const cd = document.getElementById('fd-cd');
      function tick() {
        const t = nyTime(cd.dataset.day, '14:00') - Date.now();
        if (t <= 0) { cd.innerHTML = '<div><b>Now</b><span>decision day</span></div>'; return; }
        const d = Math.floor(t / 864e5), h = Math.floor(t % 864e5 / 36e5), m = Math.floor(t % 36e5 / 6e4);
        cd.innerHTML = '<div><b>' + d + '</b><span>days</span></div><div><b>' + h + '</b><span>hours</span></div><div><b>' + m + '</b><span>min</span></div>';
      }
      tick(); setInterval(tick, 30000);
      const etWhen = iso => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + new Date(iso).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }) + ' ET';
      async function load() {
        try {
          const f = await api('/api/fed');
          if (f.events) document.getElementById('fd-ev').innerHTML = f.events.length ? f.events.map(e => '<li><span class="fd-when">' + esc(etWhen(e.date)) + '</span><span>' + esc(e.title) + (e.impact === 'High' ? ' 🔴' : '') + '</span></li>').join('') : '<li><span>No Fed speeches or events on the calendar for the coming days.</span></li>';
          if (f.statements && f.statements.length) {
            const lean = f.statements.filter(s => s.tone !== 'neutral');
            document.getElementById('fd-st').innerHTML = (lean.length ? lean : f.statements).slice(0, 20).map(s => '<li class="fd-st"><span class="fd-tone ' + esc(s.tone) + '">' + esc(s.tone) + '</span><span><a href="' + SHARE + '/n/' + s.id + '">' + esc(s.headline) + '</a><time datetime="' + esc(s.created_at) + '">' + timeAgo(s.created_at) + '</time></span></li>').join('');
            const t = f.tally || {}, h = t.hawkish || 0, n = t.neutral || 0, d = t.dovish || 0, tot = Math.max(1, h + n + d);
            document.getElementById('fd-tally').innerHTML = '<div class="fd-tally" role="img" aria-label="Last 7 days: ' + h + ' hawkish, ' + n + ' neutral, ' + d + ' dovish"><i class="h" style="width:' + (h * 100 / tot).toFixed(1) + '%"></i><i class="n" style="width:' + (n * 100 / tot).toFixed(1) + '%"></i><i class="d" style="width:' + (d * 100 / tot).toFixed(1) + '%"></i></div>' +
              '<div class="fd-legend"><span>Hawkish <b>' + h + '</b></span><span>Neutral <b>' + n + '</b></span><span>Dovish <b>' + d + '</b></span><span>last 7 days</span></div>';
          }
        } catch (e) {}
      }
      load(); setInterval(() => { if (!document.hidden) load(); }, 180000);
    })();
  </script>
"""


def main():
    f = bd.get("/api/fed")
    ms = f.get("meetings") or []
    if not ms:
        print("fed.html: no meetings from the API — page left as it is")
        return
    nxt = next((m for m in ms if m["decision"]), ms[0])
    t = f.get("tally") or {}
    lean = "hawkish" if t.get("hawkish", 0) > t.get("dovish", 0) else "dovish" if t.get("dovish", 0) > t.get("hawkish", 0) else "balanced"
    desc = (f"Fed Watch: next Fed rate decision on {long_date(nxt['end'])}, with a live countdown, the FOMC meeting calendar, Fed speakers this week "
            f"and what officials are saying — hawkish or dovish.")
    body = (
        f'      <section class="fd-next" aria-labelledby="fd-next-h"><div class="lab" id="fd-next-h">Next Fed rate decision</div>'
        f'<div class="date">{esc(long_date(nxt["end"]))}</div>'
        f'<div class="sub">FOMC meeting {esc(span(nxt))} · decision usually at 2:00 p.m. New York time, press conference at 2:30 p.m.</div>'
        f'<div class="fd-cd" id="fd-cd" data-day="{esc(nxt["end"])}" aria-live="off"></div></section>\n'
        '      <div class="fd-cta"><p>🔔 Every Fed headline as a private Telegram message — free.</p><a href="https://t.me/InstantNewsLiveBot?start=follow_fed" target="_blank" rel="noopener">Fed alerts on Telegram</a></div>\n'
        f'      <section class="dcard"><h2>What Fed officials are saying</h2>\n        <p class="dtext">Our latest Fed headlines that lean one way on US interest rates. Over the last 7 days the tone is <b>{lean}</b>. Neutral remarks are counted but not listed.</p>\n'
        f'        <div id="fd-tally">{render_tally(t)}</div>\n        <ul class="fd-list" id="fd-st">\n{render_statements(f.get("statements") or [])}\n        </ul>\n      </section>\n'
        f'      <section class="dcard"><h2>Fed speakers &amp; events</h2>\n        <ul class="fd-list" id="fd-ev">\n{render_events(f.get("events") or [])}\n        </ul>\n'
        '        <p class="dlinks" style="margin-top:10px">All US data and events: <a href="/calendar.html">economic calendar</a></p>\n      </section>\n'
        f'      <section class="dcard"><h2>FOMC meeting calendar</h2>\n        <ul class="fd-list">\n{render_meetings(ms)}\n        </ul>\n'
        f'        <p class="dnote" style="margin-top:12px">Source: <a href="{esc(f.get("source") or "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm")}" target="_blank" rel="noopener" style="color:var(--red2)">Federal Reserve meeting schedule</a>. Dates are tentative until the Fed confirms them.</p>\n      </section>\n'
        '      <p class="dlinks">Also live: <a href="/news.html">breaking news</a> · <a href="/calendar.html">US economic calendar</a> · <a href="/earnings.html">earnings calendar</a> · <a href="/moo-moc.html?view=cftc">CFTC positioning</a></p>\n'
        '      <p class="dnote">The hawkish / dovish label is an automated reading of our own headlines — a guide to the tone, not a forecast. News and information only, not financial advice.</p>\n'
        '      <section class="faq" aria-labelledby="faq-h">\n        <h2 id="faq-h">Questions &amp; answers</h2>\n'
        + "\n".join(f"        <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in FAQ)
        + "\n      </section>\n" + CSS + JS
    )
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}
    html = bd.page("fed.html", "Fed Watch — Next FOMC Meeting, Fed Speakers & Hawkish/Dovish Tone | InstantNews", desc,
                   "Fed <span>Watch</span>", "The next rate decision, who speaks this week, and how Fed officials are leaning.", body, ld)
    html = html.replace('<li><a href="/fed.html">Fed</a></li>', '<li><a href="/fed.html" class="active" aria-current="page">Fed</a></li>')
    changed = []
    bd.write("fed.html", html, changed)
    print("fed.html", "updated" if changed else "unchanged", len(f.get("statements") or []), "statements")


if __name__ == "__main__":
    main()
