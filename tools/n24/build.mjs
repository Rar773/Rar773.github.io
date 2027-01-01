#!/usr/bin/env node
// Builds the pages of the website that are made from data, so that search engines and readers without JavaScript get them whole:
//   articles/<name>.html and the first stories in articles.html
//   ticker/<T>.html and ticker/index.html
//   data/imbalance/<day>.html, data/us-economic/<day>.html and data/index.html
//   the rows of earnings.html, the text of week-ahead.html, and with LIVE=1 the addresses in sitemap.xml
//   the preview pictures of pages that live from dates and numbers: the bot draws them (n.instantnews24.net/og/p/<page>.png), all others are og/<page>.jpg
//   numbers/*.html and <language>/numbers/*.html (numbers.mjs)
// The frame of every page (app/frame-*.html) and the functions that write the rows (app/n.js, part "shared") come from the
// published site itself, so these pages always look like the rest. Files are written only when something in them changed.
//   OUT=<folder of the site>  BASE=<its address, "" for the real one>  LIVE=1  node tools/n24/build.mjs
// Run by .github/workflows/articles.yml every 10 minutes.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { numbers, used } from './numbers.mjs';

const OUT = process.env.OUT || '.', BASE = process.env.BASE ?? '', LIVE = process.env.LIVE === '1', API = process.env.API || 'https://bot-production-77f512be.up.railway.app';
const SITE = 'https://instantnews24.net', SHARE = 'https://n.instantnews24.net/', TG = 'https://t.me/FastestNewsFeed', changed = [], problems = [];
const file = p => join(OUT, p), read = p => readFileSync(file(p), 'utf8');
function write(p, text) { const f = file(p); if (existsSync(f) && readFileSync(f, 'utf8') === text) return; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); changed.push(p); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(path) {
  let err; for (let i = 0; i < 3; i++) try {
    const r = await fetch(API + path, { headers: { 'user-agent': 'InstantNews/2.0 (+https://instantnews24.net)', origin: SITE }, signal: AbortSignal.timeout(40e3) }), j = await r.json();
    if (!r.ok || !j.success) throw new Error(`${path}: ${r.status} ${j.error || ''}`); return j;
  } catch (e) { err = e; await sleep(1500 * (i + 1)); }
  throw err;
}
// a few at a time, the order stays
async function each(list, fn, n = 4) { const out = []; let k = 0; await Promise.all(Array.from({ length: n }, async () => { while (k < list.length) { const i = k++; out[i] = await fn(list[i], i); } })); return out; }

// ---- the functions the browser uses too; here a time is a plain date that the browser turns into the reader's own time
const app = read('app/n.js'), shared = app.match(/\/\*shared:start\*\/([\s\S]*?)\/\*shared:end\*\//)[1], V = read('app/frame-news-article.html').match(/n\.css\?v=(\d+)/)[1];
const NY = 'America/New_York', mark = (iso, w) => `<time datetime="${iso}" data-w="${w}">${new Date(iso).toLocaleDateString('en-US', { timeZone: NY, month: 'short', day: 'numeric' })}</time>`;
const H = new Function('BASE', 'SHARE', 'when', shared + '\nreturn { esc, ico, chg, dir, NAMES, clear, numName, numBig, quo, CAT, artUrl, artImg, picHtml, ordersHtml, ordersTitle, orderWords, bellDays, bellSum, bellRows, nyDate, nyDay, crumbHtml, articleHtml, erRow, storyUrl, askHtml, fiveList, fiveDay, fiveOlder, FIVE_FROM, dayBox, fundsHtml };')(BASE, SHARE, iso => mark(iso, 'when'));
const { esc, ico, chg, dir, NAMES, quo, nyDate, nyDay, crumbHtml, storyUrl, askHtml } = H;
// search results show about 155 characters: a whole sentence when one fits, otherwise whole words
function clip(t, n = 156) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const ends = [...t.slice(0, n + 1).matchAll(/[.!?](?= )/g)].map(m => m.index + 1).filter(i => i >= 80); return ends.length ? t.slice(0, ends.at(-1)) : t.slice(0, n - 1).replace(/[\s,;:–—-]+\S*$/, '') + '…'; }
const frames = {};
function page(p, on, js, o) {
  const f = frames[on + js] ||= read(`app/frame-${on}-${js}.html`), ld = [].concat(o.ld || []), url = p.replace(/(^|\/)index\.html$/, '$1');
  const crumbs = o.crumbs && { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [...o.crumbs, [o.name || o.title, '/' + url]].map(([name, h], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + h })) };
  const marks = { TITLE: esc(o.title), DESC: esc(clip(o.desc)), MAIN: o.main, URL: url, FILE: p, IMG: esc(o.img || `${SITE}/${/^(?:ticker|data)\//.test(p) ? `og/${p.split('/')[0]}.jpg` : 'preview.png'}`), HEAD: [o.head || '', ...[...ld, crumbs].filter(Boolean).map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`)].filter(Boolean).join('\n') };
  let h = f.replace(/@@(TITLE|DESC|MAIN|URL|FILE|IMG|HEAD)@@/g, (_, k) => marks[k]);
  if (o.article) { h = h.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">'); if (o.photo) h = h.replace(/\n<meta property="og:image:(?:width|height)" content="\d+">/g, ''); }
  if (o.noindex) h = h.replace(/\n<meta name="robots" content="max-image-preview:large">/, '').replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex, follow">');
  write(p, h);
}
// a live preview picture: v changes together with what it shows, so X and others load it again. The bot is asked first whether it has one (only for a new address)
const nowImg = p => existsSync(file(p)) ? (read(p).match(/<meta property="og:image" content="([^"]*)"/) || [])[1] || '' : '', asked = new Map();
async function pic(name, v, was = '') {
  if (!LIVE) return ''; const u = `${SHARE}og/p/${name}.png?v=${encodeURIComponent(v)}`; if (was === u) return u;
  if (!asked.has(u)) asked.set(u, fetch(u, { headers: { 'user-agent': 'InstantNews/2.0 (+https://instantnews24.net)' }, redirect: 'manual', signal: AbortSignal.timeout(20e3) }).then(async r => { await r.arrayBuffer(); return r.status === 200 && /^image\/png/.test(r.headers.get('content-type') || '') ? 1 : r.status === 404 ? 0 : -1; }).catch(() => -1));
  const ok = await asked.get(u); return ok > 0 ? u : ok < 0 && was.startsWith(SHARE + 'og/p/') ? was : ''; // the bot does not answer: what stands there stays
}
const setImg = (h, u) => h.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*/g, (_, a) => a + esc(u));
const setHead = (h, title, desc) => h.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`).replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, (_, a) => a + title).replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, (_, a) => a + desc);
const org = { '@type': 'Organization', name: 'InstantNews', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' } };
const back = (h, t) => crumbHtml(h, t), tgButton = (terms, text) => `<button type="button" class="btn go" data-tgterms="${esc(terms)}">${TGI}${esc(text)}</button>`;
const TGI = ico('tg', 20), sitemap = {}, lastmod = {}; // lastmod: the day of the newest text in a page of the site
const swap = (text, name, body) => { const a = `<!-- ${name}:START -->`, b = `<!-- ${name}:END -->`, i = text.indexOf(a), j = text.indexOf(b); if (i < 0 || j < 0) throw new Error('mark not found: ' + name); return text.slice(0, i + a.length) + body + text.slice(j); };
const loc = (u, last, pri, freq) => `  <url><loc>${SITE}/${u}</loc>${last ? `<lastmod>${last.slice(0, 10)}</lastmod>` : ''}${freq ? `<changefreq>${freq}</changefreq>` : ''}<priority>${pri}</priority></url>`;

// ---------------------------------------------------------------- articles
async function articles() {
  const list = []; let before = 2147483647; for (;;) { const { data } = await get(`/api/articles?limit=200&before=${before}`); list.push(...data); if (data.length < 200) break; before = data.at(-1).id; }
  // the newest can still change; older ones are written again only for a new look of the site
  const todo = list.filter((a, i) => { if (i < 15) return true; const f = file(`articles/${a.slug}.html`); return !existsSync(f) || !readFileSync(f, 'utf8').includes('n.css?v=' + V); });
  await each(todo, async it => {
    const a = (await get('/api/articles?s=' + encodeURIComponent(it.slug))).data[0]; if (!a || !/^[a-z0-9-]{1,90}$/.test(a.slug)) return;
    const title = quo(a.title), url = `${SITE}/articles/${a.slug}.html`, own = /^[\w.-]{1,80}$/.test(a.card || '') ? `${SITE}/pics/${a.card}` : '', img = own || a.image_url || `${SHARE}og/a${a.id}.png`, data = { id: a.id, slug: a.slug, title, created_at: a.created_at };
    page(`articles/${a.slug}.html`, 'news', 'article', { title: title + ' | InstantNews', name: title, desc: a.dek || a.title, img, article: true, photo: !!(own || a.image_url), crumbs: [['News', '/news.html'], ['Longer stories', '/articles.html']],
      ld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: title, description: a.dek || title, image: [img], datePublished: a.created_at, dateModified: a.created_at, mainEntityOfPage: url, articleSection: H.CAT[a.category] || 'News', author: { '@type': 'Organization', name: 'InstantNews', url: SITE }, publisher: org },
      head: `<meta property="article:published_time" content="${esc(a.created_at)}">`,
      main: `<main class="narrow art" id="main">${H.articleHtml(a)}</main>\n<script type="application/json" id="article-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` });
  });
  write('articles.html', swap(read('articles.html'), 'LIST', list.slice(0, 13).map((a, i) => H.picHtml(a, i === 0)).join('')));
  // articles of the last two days for Google News; at least the newest one, an empty list counts as an error there
  const fresh = list.filter((a, i) => !i || Date.now() - Date.parse(a.created_at) < 48 * 36e5), xml = t => esc(t).replace(/&#39;/g, '&apos;');
  if (LIVE && list.length) write('news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${fresh.map(a => `  <url><loc>${SITE}/articles/${a.slug}.html</loc><news:news><news:publication><news:name>InstantNews</news:name><news:language>en</news:language></news:publication><news:publication_date>${new Date(a.created_at).toISOString()}</news:publication_date><news:title>${xml(a.title)}</news:title></news:news></url>`).join('\n')}\n</urlset>\n`);
  sitemap.ARTICLES = [loc('articles.html', '', '0.9', 'hourly'), ...list.map(a => loc(`articles/${a.slug}.html`, a.created_at, '0.7'))];
  return `${list.length} articles`;
}

// ---------------------------------------------------------------- stocks and coins
// a reason must read as a plain statement about the share: no talk about headlines, no second thoughts, no first person
const BAD = /\bheadlines?\b|\bclosest\b|\bwait\b|\brevised\b|\bframing\b|\blet me\b|\bactually\b|\bmy own\b|\bI(['’]m|['’]ll| am| will| should| need)\b|(n['’]t|\bnot) (state|say|give|mention|specify|provide|explain)|\bno (stated )?(cause|reason|explanation)\b|not (stated|given|specified)/i;
const COIN = new Set(['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'BNB', 'WLFI']);
// "SpaceX $SPCX is climbing" → "SpaceX is climbing", "NVDA is falling" → "Nvidia is falling"
const plainWhy = (t, sym, name) => t.replace(new RegExp(`(${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\s*\\(?\\$?${sym}\\b\\)?`, 'g'), '$1').replace(new RegExp(`\\$${sym}\\b${sym.length > 2 ? `|\\b${sym}\\b` : ''}`, 'g'), name).replace(/\$([A-Z]{1,5})\b/g, (_, x) => NAMES[x] || x);
let tickerPages = [];
// below the reason for a move: the same reason next to the reader's own chart (the texts are those of the page of our extension, so they exist in every language)
const onChart = `<a class="notice" href="${BASE}/extension.html">${ico('chart', 24)}<span><strong>News on your TradingView chart</strong>See why a stock is moving without leaving your chart. Live headlines sit in a small panel on top of it.</span>${ico('right', 20)}</a>`;
// coins with a chart above their headlines: those our server has prices of (GECKO in the bot). coin.js draws it, here is the room for it (30 Dec 2026)
const CHART = new Set(['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ZEC', 'ADA', 'LINK', 'LTC', 'AVAX', 'HYPE']);
const coinCard = `<section class="card cc" id="cc"><div class="cch"><h2 class="s">Price and headlines</h2><div class="seg" role="group" aria-label="Period"><button type="button" data-d="1" aria-pressed="false">24 hours</button><button type="button" data-d="7" aria-pressed="true">7 days</button><button type="button" data-d="30" aria-pressed="false">30 days</button></div></div><figure class="nc"><div class="pl" tabindex="0" role="img" aria-label="Chart of the price. The headlines are in the list below."></div><div class="yl" aria-hidden="true"></div><div class="xl" aria-hidden="true"></div></figure><div class="ccn"><button type="button" class="ib" aria-label="Previous headline">${ico('left', 20)}</button><div class="ccl"><span class="sk" style="width:38%;height:16px"></span><span class="sk" style="width:94%;height:18px"></span></div><button type="button" class="ib" aria-label="Next headline">${ico('right', 20)}</button></div><p class="note ccw">Each red dot is a headline. Tap one to read it.</p></section>
`;
async function tickers() {
  const about = {}, why = {};
  try { for (const a of (await get('/api/ticker-about')).data) if ((a.about || '').trim()) about[a.ticker] = a; } catch (e) { problems.push('about: ' + e.message); }
  try { for (const w of (await get('/api/ticker-why')).data) if (!BAD.test(w.text || '') && String(w.text || '').split(/\s+/).length <= 60) why[w.ticker] ||= w; } catch (e) { problems.push('why: ' + e.message); }
  const all = (await get('/api/tickers?min=3')).data.filter(x => /^[A-Z]{1,5}$/.test(x.ticker)).slice(0, 200), today = nyDay(new Date().toISOString());
  const name = t => NAMES[t] || about[t]?.name || t, long = d => nyDate(d + 'T17:00:00Z', { weekday: 'long', month: 'long', day: 'numeric' }), noun = t => COIN.has(t) ? '' : ' stock';
  const reason = t => { const w = why[t]; if (!w || (Date.parse(today) - Date.parse(w.day)) / 864e5 > 3) return null; const up = w.pct > 0, n = name(t); return { ...w, up, q: w.day === today ? `Why is ${n}${noun(t)} ${up ? 'up' : 'down'} today?` : `Why did ${n}${noun(t)} ${up ? 'rise' : 'fall'} on ${long(w.day).split(',')[0]}?`, text: plainWhy(w.text, t, n) }; };
  const row = (i, t) => `<article class="row" data-id="${i.id}"><time datetime="${i.at}" data-w="short">${nyDate(i.at, { month: 'short', day: 'numeric' })}</time><div><h3><a href="${storyUrl(i.id)}">${esc(i.title)}</a></h3><div class="meta">${i.big ? '<span class="bn">Big news</span>' : ''}<span>${esc(i.topic)}</span>${i.note ? `<span>${esc(i.note)}</span>` : ''}${(i.tickers || []).filter(x => x !== t).map(x => `<span>${esc(name(x))}</span>`).join('')}</div></div></article>`;
  const built = (await each(all, async x => {
    const t = x.ticker; let rows; try { rows = (await get(`/api/feed?limit=40&ticker=${t}`)).data; } catch (e) { problems.push(`${t}: ${e.message}`); return existsSync(file(`ticker/${t}.html`)) ? { t, n: x.n, last: x.last } : null; }
    return rows.length ? { t, n: x.n, last: x.last, rows } : null;
  })).filter(Boolean);
  for (const { t, rows } of built) {
    if (!rows) continue; const n = name(t), w = reason(t), ab = about[t], others = built.filter(b => b.t !== t).slice(0, 8), shown = rows.slice(0, 12);
    const aboutText = (ab?.about || '').trim(), img = await pic('ticker-' + t, rows[0].id, nowImg(`ticker/${t}.html`));
    // 28 Dec: people ask search engines "why is Coinbase stock down today". When we know the reason, the page says so in its title and its first sentence there
    const sy = n === t ? '' : ` (${t})`, head = !w ? `${n}${sy} news today and price` : w.day === today ? w.q + sy : `Why ${n}${sy}${noun(t)} ${w.up ? 'rose' : 'fell'} on ${nyDate(w.day + 'T17:00:00Z', { month: 'long', day: 'numeric' })}`;
    page(`ticker/${t}.html`, 'markets', CHART.has(t) ? 'coin' : 'ticker', { title: `${head}${head.length > 52 ? '' : ' | InstantNews'}`, name: n, img, crumbs: [['Markets', '/markets.html'], ['Stocks and coins in the news', '/ticker/']],
      desc: w ? `${w.text} With all ${n} headlines, seconds after they break.` : `${nyDate(rows[0].at, { month: 'short', day: 'numeric' })}: ${rows[0].title.replace(/[.!]$/, '')}. ${rows.length >= 40 ? 'All' : rows.length} ${n} headlines in plain words, seconds after they break.`,
      ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${n} news`, description: clip(w ? `${w.q} ${w.text}` : aboutText || `Latest ${n} news`), url: `${SITE}/ticker/${t}.html`, about: { '@type': 'Thing', name: n }, publisher: org },
      main: `<main class="narrow" id="main" data-t="${t}" style="gap:26px"><div class="intro">${back('/ticker/', 'Stocks and coins')}<h1>${esc(n)} news</h1><div class="pxl" id="px"><span class="sk" style="width:170px;height:28px"></span></div></div>
${CHART.has(t) ? coinCard : ''}${w ? `<section class="card" style="gap:8px"><h2 style="font-size:20px">${esc(w.q)}</h2><p class="pxl" style="font-size:20px;height:auto"><span class="${w.up ? 'up' : 'down'}">${chg(w.pct)}</span></p><p class="note" style="font-size:17px">${esc(w.text)}</p></section>\n${onChart}\n` : ''}<div class="acts"><button type="button" class="btn quiet" id="fol" aria-pressed="false">${ico('plus', 20)}Follow</button>${tgButton('$' + t, 'Telegram alerts')}</div>
<section><div class="hrow"><div class="dn"><h2 class="s" id="rh">Latest headlines</h2></div><div class="chips wrap"><label class="chip dpick">${ico('cal', 18)}<span>Pick a day</span><input type="date" id="pday" min="2026-11-24" aria-label="Pick a day"></label><button type="button" class="chip" id="now" hidden>Latest headlines</button></div></div><div class="lst rows" id="rows">${shown.map(i => row(i, t)).join('')}</div><button type="button" class="btn quiet" id="more" style="margin-top:12px;width:100%"${rows.length > 12 ? '' : ' hidden'}>Show older headlines</button></section>
${aboutText ? `<section><h2 class="s">About ${esc(n)}</h2><p class="note" style="font-size:17px;margin-top:8px">${esc(aboutText)}</p></section>\n` : ''}<section><h2 class="s">Also in the news</h2><div class="chips wrap" style="margin-top:12px">${others.map(b => `<a class="chip" href="${BASE}/ticker/${b.t}.html">${esc(name(b.t))}</a>`).join('')}<a class="chip" href="${BASE}/ticker/">All of them</a></div></section></main>` });
  }
  const lastDay = Object.values(why).map(w => w.day).sort().at(-1) || '', movers = built.map(b => [b, reason(b.t)]).filter(([, w]) => w && w.day === lastDay).sort((a, b) => Math.abs(b[1].pct) - Math.abs(a[1].pct)).slice(0, 6);
  const small = b => `${b.n} headlines, the latest on ${nyDate(b.last, { month: 'short', day: 'numeric' })}`;
  page('ticker/index.html', 'markets', 'tickers', { title: 'Stock and crypto news by ticker | InstantNews', name: 'Stocks and coins in the news', crumbs: [['Markets', '/markets.html']],
    desc: 'One page for every stock and coin in the news: Nvidia, Tesla, Apple, Bitcoin and more, with the price, the reason for its move and all headlines.',
    main: `<main class="narrow" id="main" style="gap:26px"><div class="intro">${back('/markets.html', 'Markets')}<h1>Stocks and coins in the news</h1><p class="lede">One page for each, with the reason for its move and every headline.</p></div><form class="field" id="find" role="search">${ico('search', 21)}<input type="search" placeholder="Find a company or coin" aria-label="Find a company or coin" autocomplete="off" enterkeyhint="search" maxlength="30"></form>
${movers.length ? `<section><h2 class="s">Biggest moves ${lastDay === today ? 'today' : 'on ' + long(lastDay).split(',')[0]}</h2><div class="lst">${movers.map(([b, w]) => `<a class="mv" href="${BASE}/ticker/${b.t}.html"><b><span>${esc(name(b.t))}</span><span class="num ${w.up ? 'up' : 'down'}">${chg(w.pct)}</span></b><span>${esc(w.text)}</span></a>`).join('')}</div></section>\n` : ''}${askHtml('all')}<section id="all"><h2 class="s">All of them</h2><div class="lst tks">${built.map(b => `<div class="tkr" data-t="${b.t}" data-n="${esc(name(b.t))}"><a href="${BASE}/ticker/${b.t}.html"><b>${esc(name(b.t))}${name(b.t) === b.t ? '' : ` <span class="sy">${b.t}</span>`}</b><small>${small(b)}</small></a><span class="num"></span><button type="button" class="ib" aria-pressed="false" aria-label="Follow ${esc(name(b.t))}">${ico('plus', 20)}</button></div>`).join('')}</div><p class="empty" id="nofind" hidden></p></section></main>` });
  tickerPages = built.map(b => b.t); sitemap.TICKERS = [loc('ticker/', '', '0.6', 'daily'), ...built.map(b => loc(`ticker/${b.t}.html`, [b.last, reason(b.t)?.updated_at].filter(Boolean).map(x => new Date(x).toISOString()).sort().at(-1), '0.5', 'daily'))]; // a new reason is news too
  return `${built.length} tickers`;
}

// ---------------------------------------------------------------- company results
async function results() {
  const l = (await get('/api/earnings?days=14')).data || []; if (!l.length) return 'company results not ready, the page stays'; // right after a restart of the bot the list is empty for a minute
  const t = nyDay(new Date().toISOString()), pages = new Set(tickerPages.length ? tickerPages : existsSync(file('ticker')) ? readdirSync(file('ticker')).filter(f => /^[A-Z]+\.html$/.test(f)).map(f => f.slice(0, -5)) : []);
  const time = e => e.time === 'bmo' ? '<small>before</small>open' : e.time === 'amc' ? '<small>after</small>close' : 'Any time', up = l.filter(e => e.date >= t), old = l.filter(e => e.date < t).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.marketCap || 0) - (a.marketCap || 0)), by = new Map(); for (const e of up) by.set(e.date, [...(by.get(e.date) || []), e]);
  const sec = (h, x) => `<section class="dsec"><h2 class="s">${h}</h2><div>${x.map(e => H.erRow(e, time(e), pages.has(e.symbol))).join('')}</div></section>`;
  const body = (by.size ? [...by].map(([d, x]) => sec(nyDate(d + 'T17:00:00Z', { weekday: 'long', month: 'long', day: 'numeric' }), x)).join('') : '<p class="empty">No large US company reports in the next two weeks.</p>') + (old.length ? sec('Reported in the last days', old) : '');
  let h = swap(read('earnings.html'), 'ER', body); h = h.replace(/\n?<script type="application\/json" id="tp">.*?<\/script>/, ''); h = h.replace(/<script src="[^"]*\/app\/n\.js/, m => `<script type="application/json" id="tp">${JSON.stringify([...pages].sort())}</script>\n` + m);
  write('earnings.html', h); return `${l.length} companies`;
}

// ---------------------------------------------------------------- past days
async function days() {
  const imb = {}, eco = {}, dd = d => d + 'T17:00:00Z', long = d => nyDate(dd(d), { month: 'long', day: 'numeric', year: 'numeric' }), wd = d => nyDate(dd(d), { weekday: 'long' }), short = d => nyDate(dd(d), { month: 'short', day: 'numeric' });
  for (const r of (await get('/api/imbalances?limit=200')).data) (imb[nyDay(r.created_at)] ||= {})[r.type] ||= r;
  let before = 2147483647, more = null; for (let i = 0; i < 8; i++) { const j = await get(`/api/feed?f=data&flat=1&limit=100&before=${before}`); for (const r of j.data) (eco[nyDay(r.at)] ||= []).push(r); more = j.next; if (!j.next) break; before = j.next; }
  // the oldest day of the window may be cut in the middle: a page that is already there stays
  const cut = Object.keys(eco).sort()[0]; if (more && cut && existsSync(file(`data/us-economic/${cut}.html`)) && Object.keys(eco).length > 20) delete eco[cut];
  const have = k => existsSync(file('data/' + k)) ? readdirSync(file('data/' + k)).filter(f => /^\d{4}-\d\d-\d\d\.html$/.test(f)).map(f => f.slice(0, 10)) : [];
  // numbers only: "US core inflation (PCE) in a year: 3.4%"; a forecast of a bank or a sentence is not a number of the day
  const num = r => { const k = r.title.lastIndexOf(': '), v = k > 0 ? r.title.slice(k + 2) : ''; return /^[−+-]?\$?\d/.test(v) && v.length < 34 && r.title.length < 120 && !/ jobs (?:added|lost)/.test(v) ? { ...r, n: r.title.slice(0, k), v } : null; };
  // "Interest rate in Japan", "Inflation in Tokyo in a year": not a US number
  const abroad = r => / in (?!New York|Texas)[A-Z][\w ]+(?: \((?!Fed)[^)]*\))?(?: in a (?:month|year))?$|in the (?:UK|eurozone)$|^What companies in/.test(r.n);
  const ecoDays = {}; for (const d in eco) { const l = eco[d].map(num).filter(Boolean); if (l.some(r => !abroad(r))) ecoDays[d] = { l, say: eco[d].filter(r => r.text && !num(r)) }; }
  // a day that once had a page but no US number (a holiday, a weekend) keeps its address and says so
  const oldest = Object.keys(eco).sort()[0] || '9999', empty = have('us-economic').filter(d => d > oldest && !ecoDays[d]);
  const I = [...new Set([...have('imbalance'), ...Object.keys(imb)])].sort(), E = [...new Set([...have('us-economic'), ...Object.keys(ecoDays)])].filter(d => !empty.includes(d)).sort();
  const pn = (l, d, k, live) => { const i = l.indexOf(d), a = l[i - 1], b = l[i + 1]; return `<nav class="pn" aria-label="Other days">${a ? `<a href="${BASE}/data/${k}/${a}.html">Day before<b>${nyDate(dd(a), { weekday: 'short', month: 'short', day: 'numeric' })}</b></a>` : '<span></span>'}${b ? `<a href="${BASE}/data/${k}/${b}.html">Day after<b>${nyDate(dd(b), { weekday: 'short', month: 'short', day: 'numeric' })}</b></a>` : live}</nav>`; };
  const crumbs = [['Calendar', '/calendar.html'], ['Past numbers by day', '/data/']], hmNY = iso => new Date(iso).toLocaleTimeString('en-US', { timeZone: NY, hour: 'numeric', minute: '2-digit' }) + ' in New York';
  const say = v => v == null ? 'no number' : (v < 0 ? '−' : '+') + '$' + (Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toFixed(1) + ' billion' : Math.abs(v) + ' million');
  for (const d in imb) {
    const x = imb[d], m = x.MOC || x.MOO, title = `MOO and MOC imbalance on ${long(d)} | InstantNews`;
    const card = r => `<section class="card"><h2 style="font-size:20px">${esc(H.ordersTitle(r).replace(/^(Today|\w+day)'s (open|close)/, (_, a, b) => b === 'open' ? 'At the open' : 'At the close'))}</h2><p class="kick"><time datetime="${r.created_at}" data-w="hm">${hmNY(r.created_at)}</time>, ${r.type}</p>${H.ordersHtml(r)}<div class="say"><p>${esc(H.orderWords(r))}</p></div></section>`;
    page(`data/imbalance/${d}.html`, 'calendar', 'day', { title, name: `Orders at the bell on ${long(d)}`, crumbs, desc: `Market on Open and Market on Close imbalance on ${long(d)}: S&P 500 ${say(m.sp500)}, Nasdaq 100 ${say(m.nasdaq)}, big 7 tech ${say(m.mag7)} at the ${m.type === 'MOC' ? 'close' : 'open'}.`,
      ld: { '@context': 'https://schema.org', '@type': 'Dataset', name: `MOO and MOC imbalance on ${long(d)}`, description: `Order imbalances for the opening and the closing price of US stocks on ${long(d)}: S&P 500, Nasdaq 100, Dow 30 and the big 7 tech stocks.`, url: `${SITE}/data/imbalance/${d}.html`, temporalCoverage: d, creator: { '@type': 'Organization', name: 'InstantNews', url: SITE }, isAccessibleForFree: true, license: SITE + '/terms.html' },
      main: `<main class="narrow" id="main" style="gap:24px"><div class="intro">${back('/data/', 'Past numbers')}<h1>Orders at the bell on ${long(d).replace(/, \d{4}$/, '')}</h1><p class="lede">${wd(d)}. How much more people wanted to buy than sell at the opening and the closing price.</p></div>${x.MOO ? card(x.MOO) : ''}${x.MOC ? card(x.MOC) : ''}${askHtml('bell')}${pn(I, d, 'imbalance', `<a href="${BASE}/moo-moc.html">Newest<b>Orders now</b></a>`)}<div class="lst">${ecoDays[d] || E.includes(d) ? lrow(`/data/us-economic/${d}.html`, 'US numbers of that day', 'What came out and what was expected', 'cal') : ''}${lrow('/numbers/moc-imbalance.html', 'What is a MOC imbalance?', 'The meaning, the times and the usual size', 'info')}</div></main>` });
  }
  // 26 Dec: people ask Google for "US unemployment rate December 2026" or "ISM manufacturing PMI December 2026", so the number everybody waited
  // for stands in the title under the name they type, with the result. Until then the title of the jobs report did not even say "jobs".
  const CALLED = [[/^Fed interest rate/, 'Fed interest rate'], [/^Jobs added in a month/, 'jobs report'], [/^Inflation \(CPI\) in a year/, 'inflation rate (CPI)'], [/^Core inflation \(CPI\) in a year/, 'core inflation rate (CPI)'], [/^Inflation \(PCE\) in a year/, 'PCE inflation'], [/^Core inflation \(PCE\) in a year/, 'core PCE inflation'], [/^Unemployment rate/, 'unemployment rate'], [/^Economic growth \(GDP\)/, 'GDP growth'], [/^Producer prices in a year/, 'producer prices (PPI)'], [/^Retail sales in a month/, 'retail sales'], [/^Factory activity \(ISM\)/, 'ISM manufacturing PMI'], [/^Services activity \(ISM\)/, 'ISM services PMI'], [/^Consumer confidence/, 'consumer confidence'], [/^Consumer mood \(Michigan/, 'consumer sentiment (Michigan)'], [/^Durable goods orders$/, 'durable goods orders'], [/^Job openings/, 'job openings (JOLTS)'], [/^Private jobs added \(ADP\)/, 'ADP private jobs'], [/^New US jobless claims/, 'jobless claims'], [/^Factories in New York State/, 'Empire State factory index'], [/^Factories around Philadelphia/, 'Philadelphia Fed factory index'], [/^New homes sold/, 'new home sales'], [/^Existing homes sold/, 'existing home sales'], [/^Homes started, yearly/, 'housing starts'], [/^Inflation Americans expect/, 'inflation expectations (New York Fed)'], [/^New orders of US factories \(ISM\)/, 'ISM factory orders'], [/^New orders of US service/, 'ISM services orders'], [/^Factory activity \(S&P/, 'manufacturing PMI (S&P Global)'], [/^Personal income/, 'personal income'], [/^Crude oil stocks in a week$/, 'crude oil inventories'], [/^Crude oil stocks/, 'crude oil stocks (API)'], [/^30-year mortgage/, '30-year mortgage rate']];
  const bare = r => r.n.replace(/^US /, ''), cap = s => s[0].toUpperCase() + s.slice(1), expd = r => (/Expected ([^,]+(?:,\d{3})*)/.exec(r.note || '') || [])[1], same = (a, b) => parseFloat(a.replace(/[^\d.−-]/g, '').replace('−', '-')) === parseFloat(b.replace(/[^\d.−-]/g, '').replace('−', '-'));
  const known = us => { const out = []; for (const [re, name] of CALLED) { const r = us.find(x => re.test(x.n) || re.test(cap(bare(x)))); if (r) out.push({ r, name }); } return out; };
  function dayTitle(us, day) {
    const k = known(us)[0]; if (!k) return `US economic data, ${day}: ${us[0].n.replace(/^US /, '')} ${us[0].v}`; const { r, name } = k, un = name === 'jobs report' && us.find(x => /^(?:US )?unemployment rate/i.test(x.n)), e = expd(r), t = `${/^Fed/.test(name) ? '' : 'US '}${name}, ${day}: ${name === 'jobs report' ? `${r.v} jobs` : r.v}`;
    if (un && (t + un.v).length < 64) return `${t}, unemployment ${un.v}`; const long = e ? t + (same(r.v, e) ? ', as expected' : `, expected ${e}`) : t; return long.length <= 66 ? long : t;
  }
  function dayDesc(us, day) {
    const top = known(us)[0]?.r || us[0], said = known(us).filter(k => k.r !== top), rest = us.filter(r => r !== top && !said.some(k => k.r === r)), l = [...said.map(({ r, name }) => `${name} ${r.v}${expd(r) ? ` (expected ${expd(r)})` : ''}`), ...rest.map(r => `${/^(?!American|Bavaria|Michigan|Richmond|Chicago|Kansas|Philadelphia)[A-Z][a-z]/.test(bare(r)) ? bare(r)[0].toLowerCase() + bare(r).slice(1) : bare(r)} ${r.v}`)];
    let t = `All US numbers of ${day} in plain words`; for (const x of l) if ((t + x).length < 152) t += (t.includes(':') ? ', ' : ': ') + x; return t + '.';
  }
  for (const d in ecoDays) {
    const { l, say: lead } = ecoDays[d], us = l.filter(r => !abroad(r)), other = l.filter(r => !us.includes(r)), key = /inflation|jobs|unemployment|Fed interest|economic growth|retail sales|jobless|confidence|mood|ISM/i, names = [...new Set(us.map(r => r.n))].sort((a, b) => key.test(b) - key.test(a)), sm = s => s.replace(/^(?:New )?US /, '').replace(/ in a (?:month|year)$|, (?:yearly pace|change in a month)$| last week$/, ''), top = [...new Set(names.map(sm))];
    // by the time they came out; what came within the same quarter of an hour belongs together
    const groups = []; for (const r of [...us].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || !!b.big - !!a.big || b.id - a.id)) { const g = groups.at(-1); if (g && Date.parse(r.at) - Date.parse(g[0].at) < 20 * 6e4) g.push(r); else groups.push([r]); }
    const line = r => `<div class="dl"><span>${esc(r.n.replace(/^US /, ''))}</span><b>${esc(r.v)}</b>${r.note ? `<small>${esc(r.note)}</small>` : ''}</div>`.replace(/<span>([a-z])/, (_, c) => '<span>' + c.toUpperCase());
    // the numbers everybody waits for go first
    const RANK = [/^Fed interest/, /jobs report|^US jobs added/, /core inflation.*year/, /inflation \((?:PCE|CPI)\) in a year/, /core inflation/, /inflation \((?:PCE|CPI)\)/, /unemployment rate/, /economic growth/, /producer prices/, /retail sales/, /jobless claims/, /ISM\)$/, /consumer (?:confidence|mood)/, /job openings/, /durable goods orders$/, /crude oil/], rank = r => { const k = RANK.findIndex(x => x.test(r.n)); return k < 0 ? 99 : k; }; for (const g of groups) g.sort((a, b) => rank(a) - rank(b) || a.id - b.id);
    const round = iso => { const x = new Date(iso); return new Date(Math.floor(+x / 3e5) * 3e5).toISOString(); };
    page(`data/us-economic/${d}.html`, 'calendar', 'day', { title: dayTitle(us, long(d)) + ' | InstantNews', name: `US numbers on ${long(d)}`, crumbs, desc: dayDesc(us, long(d)),
      ld: { '@context': 'https://schema.org', '@type': 'Dataset', name: `US economic data on ${long(d)}`, description: `US economic numbers published on ${long(d)}: the result, what was expected and the number before. ${top.slice(0, 6).join(', ')}.`, url: `${SITE}/data/us-economic/${d}.html`, temporalCoverage: d, creator: { '@type': 'Organization', name: 'InstantNews', url: SITE }, isAccessibleForFree: true, license: SITE + '/terms.html' },
      main: `<main class="narrow" id="main" style="gap:24px"><div class="intro">${back('/data/', 'Past numbers')}<h1>US numbers on ${long(d).replace(/, \d{4}$/, '')}</h1><p class="lede">${wd(d)}. What came out, what was expected and the number before.</p></div>${lead.length ? `<section class="card" style="gap:6px"><h2 style="font-size:20px">In short</h2>${lead.map(r => `<p class="note" style="font-size:17px"><a href="${storyUrl(r.id)}">${esc(r.title)}</a></p>`).join('')}</section>` : ''}<section class="nums">${groups.map(g => { const at = round(g[0].at); return `<h2 class="gt"><time datetime="${at}" data-w="hm">${hmNY(at)}</time></h2>${g.map(line).join('')}${g === groups[0] ? askHtml('data', 'gap') : ''}`; }).join('')}${other.length ? `<h2 class="gt">Other countries</h2>${other.map(line).join('')}` : ''}</section>${pn(E, d, 'us-economic', `<a href="${BASE}/calendar.html">Next<b>Coming numbers</b></a>`)}<div class="lst">${I.includes(d) ? lrow(`/data/imbalance/${d}.html`, 'Orders at the bell of that day', 'More buyers or more sellers at the open and close', 'clock') : ''}${existsSync(file('numbers/index.html')) ? lrow('/numbers/', 'US numbers explained', 'Inflation, jobs, interest rates: newest results and charts', 'info') : ''}${lrow('/calendar.html', 'What comes next', 'All coming numbers in your own time', 'cal')}</div></main>` });
  }
  for (const d of empty) { const a = E.filter(x => x < d).at(-1), b = E.find(x => x > d); page(`data/us-economic/${d}.html`, 'calendar', 'day', { title: `No US numbers on ${long(d)} | InstantNews`, name: `US numbers on ${long(d)}`, crumbs, noindex: true, desc: `No US economic number came out on ${long(d)}.`, main: `<main class="narrow" id="main" style="gap:24px"><div class="intro">${back('/data/', 'Past numbers')}<h1>No US numbers on ${long(d).replace(/, \d{4}$/, '')}</h1><p class="lede">${wd(d)}. Nothing was published that day.</p></div><nav class="pn" aria-label="Other days">${a ? `<a href="${BASE}/data/us-economic/${a}.html">Day before<b>${nyDate(dd(a), { weekday: 'short', month: 'short', day: 'numeric' })}</b></a>` : '<span></span>'}${b ? `<a href="${BASE}/data/us-economic/${b}.html">Day after<b>${nyDate(dd(b), { weekday: 'short', month: 'short', day: 'numeric' })}</b></a>` : `<a href="${BASE}/calendar.html">Next<b>Coming numbers</b></a>`}</nav></main>` }); }
  const all = [...new Set([...I, ...E])].sort().reverse(), months = new Map(); for (const d of all) { const k = nyDate(dd(d), { month: 'long', year: 'numeric' }); months.set(k, [...(months.get(k) || []), d]); }
  page('data/index.html', 'calendar', 'day', { title: 'US economic data and MOC imbalances by day | InstantNews', name: 'Past numbers by day', crumbs: [['Calendar', '/calendar.html']], desc: 'Every US economic number with what was expected, and every opening and closing order imbalance, day by day since November 2026.',
    main: `<main class="narrow" id="main" style="gap:20px"><div class="intro">${back('/calendar.html', 'Calendar')}<h1>Past numbers by day</h1><p class="lede">What came out, what was expected, and which way the orders leaned at the bell.</p></div><div>${[...months].map(([k, l], i) => `${i === 1 ? askHtml('data', 'gap') : ''}<h2 class="mon">${k}</h2>${l.map(d => `<div class="dayrow"><b style="font-weight:500">${nyDate(dd(d), { weekday: 'short', day: 'numeric' }).replace(/^(\d+) (\w+)$/, '$2 $1')}</b><span>${E.includes(d) ? `<a href="${BASE}/data/us-economic/${d}.html">US numbers<span class="sr"> ${long(d)}</span></a>` : ''}${I.includes(d) ? `<a href="${BASE}/data/imbalance/${d}.html">Orders<span class="sr"> ${long(d)}</span></a>` : '<i></i>'}</span></div>`).join('')}`).join('')}</div></main>` });
  sitemap.DATA = [loc('data/', '', '0.6', 'daily'), ...I.map(d => loc(`data/imbalance/${d}.html`, d, '0.5')), ...E.map(d => loc(`data/us-economic/${d}.html`, d, '0.5'))];
  return `${I.length} days of orders, ${E.length} days of numbers`;
}
// ---------------------------------------------------------------- orders at the bell: the last session stands in the page itself, so that search
// engines and readers without scripts see today's numbers and not an empty frame (people look for "MOC imbalance today")
let bellAt = '';
async function bell() {
  const all = (await get('/api/imbalances?limit=200')).data || [], r = all.find(x => x.type === 'MOC'); if (!r) return 'orders not ready, the page stays';
  const d = nyDay(r.created_at), s = H.bellSum, day = o => nyDate(r.created_at, o), full = v => v == null ? 'no number' : (v < 0 ? '−' : '+') + '$' + (Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toFixed(1) + ' billion' : Math.abs(v) + ' million');
  let h = read('moo-moc.html'); h = swap(h, 'BELL', `<h2 style="font-size:20px" id="oh">${esc(H.ordersTitle(r))}</h2><p class="kick" id="ot"><time datetime="${r.created_at}">${day({ weekday: 'long', month: 'long', day: 'numeric' })}, ${new Date(r.created_at).toLocaleTimeString('en-US', { timeZone: NY, hour: 'numeric', minute: '2-digit' })} in New York</time></p><div id="ob" style="min-height:116px">${H.ordersHtml(r)}</div><div class="say" id="os"><p>${esc(H.orderWords(r))}</p></div>`);
  h = swap(h, 'BELLDAYS', H.bellRows(H.bellDays(all).slice(0, 20)));
  const title = esc(`MOC imbalance today: S&P 500 ${s(r.sp500)}, Nasdaq ${s(r.nasdaq)} (${day({ month: 'short', day: 'numeric' })}) | InstantNews`), desc = esc(`Market on Close imbalance on ${day()}: S&P 500 ${full(r.sp500)}, Nasdaq 100 ${full(r.nasdaq)}, Dow 30 ${full(r.dow30)}, Mag 7 ${full(r.mag7)}. Every past day, MOO too.`);
  write('moo-moc.html', setHead(h, title, desc)); lastmod['moo-moc.html'] = nyDay(all[0].created_at); bellAt = r.created_at.slice(0, 16).replace(/\D/g, ''); return `orders of ${d}`;
}
// ---------------------------------------------------------------- the day in five stories: the newest ones in brief.html itself and a page for every evening
async function fives() {
  const have = existsSync(file('brief')) ? readdirSync(file('brief')).filter(f => /^\d{4}-\d\d-\d\d\.html$/.test(f)).map(f => f.slice(0, 10)) : [], same = have.length > 8 && have.every(d => read(`brief/${d}.html`).includes('n.css?v=' + V)); // a new look of the site: all of them again
  const all = ((await get('/api/five?limit=' + (same ? 14 : 200))).data || []).filter(d => d.items?.length); if (!all.length) return 'no brief yet';
  const { fiveList, fiveDay, fiveOlder, FIVE_FROM } = H, day = d => d.at.slice(0, 10), own = 'translate="no" lang="en" ', two = all.slice(0, 14);
  // the browser draws the same lists with the newest stories; for readers in another language the bot translates them
  let h = swap(read('brief.html'), 'FIVE', `<section id="today"><h2 class="s">${fiveDay(two[0])}</h2>${fiveList(two[0]).replace('<ol ', '<ol ' + own)}</section>`); h = swap(h, 'FIVEOLD', `<section id="older" class="qa">${fiveOlder(two.slice(1), own)}</section>`);
  write('brief.html', setHead(h, esc(`Daily market brief, ${fiveDay(two[0]).replace(/^\w+, /, '')}: the day in five stories | InstantNews`), esc(clip(`The five stories that mattered most on ${fiveDay(two[0])}: ${two[0].items.map(i => i.title).join('; ')}.`))));
  const list = all.filter(d => day(d) >= FIVE_FROM && d.items.length > 3), days = [...new Set([...have, ...list.map(day)])].sort(), short = d => nyDate(d + 'T17:00:00Z', { weekday: 'short', month: 'short', day: 'numeric' });
  for (const x of list) {
    const d = day(x), long = nyDate(x.at, { month: 'long', day: 'numeric', year: 'numeric' }), a = days[days.indexOf(d) - 1], b = days[days.indexOf(d) + 1], url = `${SITE}/brief/${d}.html`;
    page(`brief/${d}.html`, 'news', 'day', { title: `World and market news, ${long}: five stories | InstantNews`, name: `The day in five stories, ${long}`, crumbs: [['Latest news', '/news.html'], ['The day in five stories', '/brief.html']], desc: `The five stories that mattered most on ${long} and why: ${x.items.slice(0, 3).map(i => i.title).join('; ')}.`, img: SITE + '/og/brief.jpg', article: true,
      ld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: clip(`The day in five stories, ${long}`, 108), description: clip(x.items.map(i => i.title).join('; '), 300), articleBody: x.items.map(i => `${i.title}. ${i.text}`).join('\n'), datePublished: x.at, dateModified: x.at, inLanguage: 'en', url, mainEntityOfPage: url, image: [SITE + '/og/brief.jpg'], author: org, publisher: org, isAccessibleForFree: true },
      main: `<main class="narrow" id="main" style="gap:24px"><div class="intro">${back('/brief.html', 'The day in five stories')}<h1>What mattered on ${long.replace(/, \d{4}$/, '')}</h1><p class="lede">${nyDate(x.at, { weekday: 'long' })}. The five stories of the day and why they matter.</p></div><section><h2 class="sr">The day in five stories</h2><div data-five="${d}" translate="no" lang="en">${fiveList(x)}</div></section>${askHtml('five')}<nav class="pn" aria-label="Other days">${a ? `<a href="${BASE}/brief/${a}.html">Day before<b>${short(a)}</b></a>` : '<span></span>'}${b ? `<a href="${BASE}/brief/${b}.html">Day after<b>${short(b)}</b></a>` : `<a href="${BASE}/news.html">Newest<b>Latest news</b></a>`}</nav><div class="lst">${existsSync(file(`data/us-economic/${d}.html`)) ? lrow(`/data/us-economic/${d}.html`, 'US numbers of that day', 'What came out and what was expected', 'cal') : ''}${existsSync(file(`data/imbalance/${d}.html`)) ? lrow(`/data/imbalance/${d}.html`, 'Orders at the bell of that day', 'More buyers or more sellers at the open and close', 'clock') : ''}${lrow('/brief.html', 'All daily briefs', 'The last two weeks in one place', 'info')}</div></main>` });
  }
  lastmod['brief.html'] = day(two[0]); sitemap.FIVE = days.map(d => loc(`brief/${d}.html`, d, '0.6')); return `five stories of ${days.length} days`;
}
// four pages live in the browser: for readers without JavaScript, AI assistants among them, their content of the day as plain text (28 Dec). Once a day, a browser never shows it
async function plain() {
  const today = new Date().toISOString().slice(0, 10), H2 = t => `<h2 class="s">${esc(t)}</h2>`, done = [], at = e => nyDate(e.allDay ? e.day + 'T17:00:00Z' : e.at, { weekday: 'long', month: 'long', day: 'numeric' }) + (e.allDay || e.kind === 'earnings' ? '' : ', ' + new Date(e.at).toLocaleTimeString('en-US', { timeZone: NY, hour: 'numeric', minute: '2-digit' }) + ' in New York');
  const put = async (p, key, body) => { const h = read(p); if (h.includes(`data-plain="${key}"`)) return; const b = await body(); if (b) { write(p, swap(h, 'PLAIN', `<noscript data-plain="${key}"><section>${b}</section></noscript>`)); done.push(p); } };
  const [five] = (await get('/api/five?limit=1')).data || [];
  if (five) for (const p of ['index.html', 'news.html']) await put(p, five.at.slice(0, 10), () => `${H2('The day in five stories, ' + H.fiveDay(five))}${H.fiveList(five, false)}<p class="note"><a href="${BASE}/brief.html">All daily briefs</a>, <a href="${BASE}/articles.html">longer stories</a>, <a href="${BASE}/numbers/">US numbers explained</a></p>`);
  await put('calendar.html', today, async () => { const l = ((await get('/api/coming')).data || []).filter(e => Date.parse(e.allDay ? e.day + 'T23:00:00Z' : e.at) > Date.now()).slice(0, 20); return l.length ? H2(`Coming up, as of ${nyDate(new Date().toISOString(), { month: 'long', day: 'numeric' })}`) + `<ul>${l.map(e => `<li><p><b>${esc(at(e))}: ${esc(e.title)}.</b> ${esc(e.text || '')}${e.expected ? ` Expected: ${esc(e.expected)}.` : ''}${e.last ? ` Last time: ${esc(e.last)}.` : ''}</p></li>`).join('')}</ul>` : ''; });
  await put('fed.html', today, async () => { const f = (await get('/api/fed')).data || {}, day = d => nyDate(d + 'T17:00:00Z', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), lean = { hawkish: 'leans to higher rates', dovish: 'leans to lower rates' }; return (f.meetings || []).length ? H2('The next decisions on interest rates') + `<ul>${f.meetings.filter(m => m.decision).map(m => `<li>${esc(day(m.end))}, 2:00 PM in New York</li>`).join('')}</ul>` + ((f.statements || []).length ? H2('What was said lately') + `<ul>${f.statements.slice(0, 8).map(s => `<li>${esc(nyDate(s.created_at, { month: 'long', day: 'numeric' }))}: ${esc(s.headline)}${lean[s.tone] ? ` (${lean[s.tone]})` : ''}</li>`).join('')}</ul>` : '') : ''; });
  return done.length ? `plain text in ${done.join(' ')}` : 'plain text stays';
}
// what big funds hold: the newest weekly report in the page itself, its numbers in the title (28 Dec: people look for "COT report", the page was empty for them)
async function funds() {
  const all = (await get('/api/cftc?limit=5')).data || []; if (!all.length) return 'no report of the funds yet';
  const cftcHtml = new Function(read('app/cftc.js').match(/\/\*cftc:start\*\/([\s\S]*?)\/\*cftc:end\*\//)[1] + '\nreturn cftcHtml;')(), x = cftcHtml(all, 0, H), of = re => x.ms.find(m => re.test(m.name)), n = v => Math.abs(v).toLocaleString('en-US'), sign = m => (m.net < 0 ? '−' : '+') + n(m.net), lean = (t, m) => m ? `${t} ${m.net < 0 ? 'short' : 'long'} ${n(m.net)}` : '';
  let h = swap(swap(swap(read('cftc.html'), 'FUNDWEEKS', x.weeks), 'FUNDSAY', `<section class="card" id="say"${x.say ? '' : ' hidden'}>${x.say}</section>`), 'FUNDS', x.mk); const nq = of(/^Nasdaq/), es = of(/^S&P/); if (!nq || !es) return 'report of the funds without the big indexes, the page stays';
  const on = new Date(all[0].week_ending).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }), desc = `Large funds in the CFTC report of ${on}, in contracts: ${[lean('Nasdaq 100', nq), lean('S&P 500', es), lean('gold', of(/Gold/)), lean('oil', of(/WTI|Crude/))].filter(Boolean).join(', ')}.`;
  write('cftc.html', setHead(h, esc(`COT report (${x.day}): Nasdaq ${sign(nq)}, S&P 500 ${sign(es)} | InstantNews`), esc(desc))); lastmod['cftc.html'] = nyDay(all[0].created_at || all[0].week_ending); return `funds of ${x.day}`;
}
// max pain of the next Fridays, once a day after the options of the day ended at 8:00 UTC: people look for "bitcoin max pain today", and the page itself is drawn in the browser (28 Dec)
async function maxpain() {
  const now = new Date(), day = now.toISOString().slice(0, 10), h = read('crypto-options.html'); if (h.includes(`data-mp="${day}"`) || (now.getUTCHours() < 9 && h.includes('data-mp="'))) return 'max pain stays';
  const { btc, eth } = (await get('/api/options')).data, px = v => v == null ? '–' : '$' + Math.round(v).toLocaleString('en-US'), at = (d, o) => new Date(d).toLocaleDateString('en-US', { timeZone: 'UTC', ...o }), of = e => eth.expiries.find(x => x.code === e.code)?.maxPain;
  const list = btc.expiries.filter(e => e.friday && Date.parse(e.date) > now.getTime() && of(e) != null).slice(0, 7); if (list.length < 3) return 'max pain not ready';
  const kind = e => e.quarterly ? 'End of the quarter' : e.monthly ? 'End of the month' : 'Weekly', first = list[0], md = { month: 'short', day: 'numeric' };
  const box = `<h2 class="s" data-mp="${day}">Max pain for the next Fridays</h2><p class="note" style="margin-top:6px">The price at which most open options would end worthless. Numbers of ${at(now, { month: 'long', day: 'numeric' })}.</p><div style="margin-top:6px"><div class="tr th w3"><span>Day</span><span>Bitcoin</span><span>Ether</span></div>${list.map(e => `<div class="tr w3"><span>${at(e.date, { weekday: 'short', ...md })}<small>${kind(e)}</small></span><b>${px(e.maxPain)}</b><b>${px(of(e))}</b></div>`).join('')}</div>`;
  const title = `Bitcoin max pain today: ${px(first.maxPain)} for ${at(first.date, md)}, Ether ${px(of(first))} | InstantNews`, desc = `Max pain on ${at(now, { month: 'long', day: 'numeric', year: 'numeric' })}: Bitcoin ${px(first.maxPain)} and Ether ${px(of(first))} for ${at(first.date, { month: 'long', day: 'numeric' })}. Next dates, put/call ratio, the range for this week and the chance of each price.`;
  write('crypto-options.html', setHead(swap(h, 'MAXPAIN', box), esc(title), esc(desc))); lastmod['crypto-options.html'] = day; return `max pain of ${day}`;
}
// ---------------------------------------------------------------- the week ahead: our text itself in the page, its dates in the title
async function week() {
  const w = (await get('/api/weekly?limit=1')).data?.[0]; if (!w) return 'no weekly text yet';
  const { weekHtml, weekMore } = new Function(read('app/week.js').match(/\/\*week:start\*\/([\s\S]*?)\/\*week:end\*\//)[1] + '\nreturn { weekHtml, weekMore };')(), at = o => t => new Date(t).toLocaleString('en-US', { timeZone: NY, ...o }), clock = at({ hour: 'numeric', minute: '2-digit' }), wd = at({ weekday: 'long' });
  const html = weekHtml(w, H, t => `<span data-at="${t.toISOString()}" translate="no"><span>${wd(t)}</span>, ${clock(t)} in New York</span>`, at({ weekday: 'long', month: 'long', day: 'numeric' })(w.created_at), weekMore(w, ...await Promise.all(['/api/cftc?limit=6', '/api/imbalances?type=MOC&limit=20'].map(p => get(p).then(j => j.data).catch(() => []))))).replace('bars wait', 'bars');
  const d = new Date(nyDay(w.created_at) + 'T17:00:00Z'), n = d.getUTCDay(), mon = new Date(+d + (n === 6 ? 2 : n === 0 ? 1 : 1 - n) * 864e5), fri = new Date(+mon + 4 * 864e5), md = at({ month: 'long', day: 'numeric' }), days = `${md(mon)} to ${md(fri)}`;
  const text = html.replace(/<h2[^>]*>[^<]*<\/h2>/g, '').match(/<section class="card">(.*?)<\/section>/)?.[1].replace(/<[^>]+>/g, '') || '', un = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  let h = swap(read('week-ahead.html'), 'WEEK', `<div id="week" data-still>${html}</div>`); if (text) h = setHead(h, esc(`Nasdaq week ahead, ${days} | InstantNews`), esc(clip(un(text))));
  write('week-ahead.html', h); lastmod['week-ahead.html'] = nyDay(w.created_at); return `week of ${md(mon)}`;
}
// ---------------------------------------------------------------- live preview pictures of pages that already exist
async function pictures() {
  if (!LIVE) return 'no pictures in the preview'; const today = nyDay(new Date().toISOString()), w = (await get('/api/weekly?limit=1')).data?.[0]; let n = 0;
  for (const [p, name, v] of [['calendar.html', 'calendar', today], ['earnings.html', 'earnings', today], ['fed.html', 'fed', today], ['moo-moc.html', 'moo-moc', bellAt], ['week-ahead.html', 'week-ahead', w ? w.created_at.slice(0, 16).replace(/\D/g, '') : '']]) {
    if (!v) continue; const u = await pic(name, v, nowImg(p)) || `${SITE}/og/${name}.jpg`; if (u.startsWith(SHARE)) n++; write(p, setImg(read(p), u));
  }
  return `${n} live pictures`;
}
const LI = { info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.1"/>', cal: '<path d="M4 6h16v14H4z"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>' };
const lrow = (h, t, s, i) => `<a class="lrow" href="${BASE}${h}"><svg class="i" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${LI[i]}</svg><span><b>${t}</b><small>${s}</small></span>${ico('right', 20)}</a>`;

// an icon that the pages of the browser do not need
const icon = (n, s) => n === 'left' ? crumbHtml('', '').match(/<svg.*<\/svg>/)[0] : ico(n, s), numberPages = () => numbers({ get, read, write, file, BASE, LIVE, SITE, API, esc, ico: icon, org, loc, sitemap, problems, pic, nowImg });
const said = []; let bad = 0;
for (const [n, f] of [['articles', articles], ['tickers', tickers], ['results', results], ['days', days], ['fives', fives], ['orders', bell], ['week', week], ['funds', funds], ['plain', plain], ['maxpain', maxpain], ['numbers', numberPages], ['pictures', pictures]]) if (!process.env.ONLY || process.env.ONLY === n) try { said.push(await f()); } catch (e) { bad++; problems.push(`${n}: ${e.stack || e}`); }
if (LIVE && !bad) { let s = read('sitemap.xml'); for (const k in sitemap) { if (!s.includes(`<!-- ${k}:START -->`)) s = s.replace('</urlset>', `  <!-- ${k}:START --><!-- ${k}:END -->\n</urlset>`); s = swap(s, k, '\n' + sitemap[k].join('\n') + '\n  '); } for (const p in lastmod) if (lastmod[p]) s = s.replace(new RegExp(`(/${p.replace('.', '\\.')}</loc>)(?:<lastmod>[^<]*</lastmod>)?`), (_, a) => `${a}<lastmod>${lastmod[p]}</lastmod>`); write('sitemap.xml', s); }
if (process.env.TEXTS) writeFileSync(process.env.TEXTS, JSON.stringify([...used], null, 0)); // the list of texts for translators
console.log(`${said.join(', ')} | changed: ${changed.length ? changed.length > 12 ? changed.length + ' files' : changed.join(', ') : 'nothing'}`); for (const p of problems) console.log('::warning::' + String(p).slice(0, 400));
process.exit(bad ? 1 : 0);
