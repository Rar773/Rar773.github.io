#!/usr/bin/env python3
"""Feeds (10 Dec 2026), rebuilt every 15 minutes by GitHub Actions:

  /feed.xml      RSS of the latest 50 headlines (news readers like Feedly, aggregators)
  /alerts.xml    RSS of HIGH ALERTs only
  /calendar.ics  this week's US economic releases (high and medium impact) — subscribe once in Google/Apple/Outlook calendar
"""
import datetime, hashlib, os, re, sys
from email.utils import format_datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_data as bd

SITE, esc = bd.SITE, bd.esc
SHARE = "https://n.instantnews24.net"


def dt(iso):
    return datetime.datetime.fromisoformat(iso.replace("Z", "+00:00"))


PLAIN = {}


def rss(rows, path, title, desc):
    items = []
    for r in rows:
        raw = re.sub(r"\s+", " ", r["headline"]).strip()
        # the headline as the website shows it (29 Dec 2026): no capitals, no $BTC at the end; an older one that the website no longer lists only loses its symbols
        h = PLAIN.get(r["id"]) or re.sub(r"(?:\s*\$[A-Z]{1,5})+\s*\.?$|(?<!\.)\.$", "", raw).strip()
        body = "\n".join(l for l in (r.get("content") or "").split("\n") if l.strip())[:1200]
        if body == raw or body.isupper():
            body = h
        link = f"{SHARE}/n/{r['id']}"
        items.append(f"""    <item>
      <title>{esc(("🚨 " if r.get("high_alert") else "") + h)}</title>
      <link>{link}</link>
      <guid isPermaLink="false">instantnews-{r['id']}</guid>
      <pubDate>{format_datetime(dt(r['created_at']))}</pubDate>
      <category>{esc(r.get('category') or 'news')}</category>
      <description>{esc(body or h)}</description>
    </item>""")
    built = format_datetime(dt(rows[0]["created_at"])) if rows else format_datetime(datetime.datetime.now(datetime.timezone.utc))
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>{esc(title)}</title>
    <link>{SITE}/news.html</link>
    <atom:link href="{SITE}/{path}" rel="self" type="application/rss+xml"/>
    <description>{esc(desc)}</description>
    <language>en</language>
    <lastBuildDate>{built}</lastBuildDate>
    <ttl>5</ttl>
    <image><url>{SITE}/icon-512.png</url><title>{esc(title)}</title><link>{SITE}/</link></image>
{chr(10).join(items)}
  </channel>
</rss>
"""


def ics_text(s):
    return str(s).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def ics(events):
    out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//InstantNews//US Economic Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
           "X-WR-CALNAME:US Economic Calendar (InstantNews)", "X-WR-CALDESC:High and medium impact US economic releases. Live numbers: https://t.me/FastestNewsFeed",
           "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"]
    starts = [dt(e["date"]) for e in events if e.get("date")]
    # a stable stamp (earliest event), so the file only changes when the events do
    stamp = (min(starts).astimezone(datetime.timezone.utc) if starts else datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)).strftime("%Y%m%dT%H%M%SZ")
    for e in events:
        try:
            start = dt(e["date"]).astimezone(datetime.timezone.utc)
        except Exception:
            continue
        end = start + datetime.timedelta(minutes=15)
        uid = hashlib.sha1(f"{e['title']}|{e['date']}".encode()).hexdigest()[:20] + "@instantnews24.net"
        parts = [f"Impact: {e.get('impact')}"]
        if e.get("forecast"):
            parts.append(f"Forecast: {e['forecast']}")
        if e.get("previous"):
            parts.append(f"Previous: {e['previous']}")
        parts.append("Actual number the second it is out: https://t.me/FastestNewsFeed")
        parts.append(f"Live calendar: {SITE}/calendar.html")
        out += ["BEGIN:VEVENT", f"UID:{uid}", f"DTSTAMP:{stamp}", f"DTSTART:{start.strftime('%Y%m%dT%H%M%SZ')}", f"DTEND:{end.strftime('%Y%m%dT%H%M%SZ')}",
                f"SUMMARY:{ics_text(('★ ' if e.get('impact') == 'High' else '') + '🇺🇸 ' + e['title'])}", f"DESCRIPTION:{ics_text(chr(10).join(parts))}",
                f"URL:{SITE}/calendar.html", "TRANSP:TRANSPARENT", "END:VEVENT"]
    out.append("END:VCALENDAR")
    # RFC 5545: lines of at most 75 octets, CRLF
    folded = []
    for line in out:
        b = line.encode()
        while len(b) > 75:
            cut = 75
            while (b[cut] & 0xC0) == 0x80:
                cut -= 1
            folded.append(b[:cut].decode())
            b = b" " + b[cut:]
        folded.append(b.decode())
    return "\r\n".join(folded) + "\r\n"


def main():
    changed = []
    for f in ("all", "big"):
        try:
            PLAIN.update({x["id"]: x["title"] for x in bd.get(f"/api/feed?limit=60&f={f}")})
        except Exception as e:
            print("plain headlines skipped:", e)
    news = bd.get("/api/news?limit=50")
    bd.write("feed.xml", rss(news, "feed.xml", "InstantNews — Breaking Financial News", "Market-moving headlines, US economic data and HIGH ALERTs within seconds."), changed)
    alerts = bd.get("/api/news?alert=1&limit=30")
    bd.write("alerts.xml", rss(alerts, "alerts.xml", "InstantNews — HIGH ALERTs", "Only the headlines that move markets."), changed)
    try:
        cal = bd.get("/api/calendar")
        bd.write("calendar.ics", ics(cal), changed) if cal else None
    except Exception as e:
        print("calendar skipped:", e)
    print(f"feeds: {len(news)} news, {len(alerts)} alerts, changed: {changed}")


if __name__ == "__main__":
    sys.exit(main())
