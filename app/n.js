// InstantNews, new look: everything the pages share (24 Dec 2026)
const API = 'https://bot-production-77f512be.up.railway.app', BASE = '', COUNT = '1' === '1', SITE = 'https://instantnews24.net', SHARE = 'https://n.instantnews24.net/', TG = 'https://t.me/FastestNewsFeed';
/*shared:start*/
// Pieces of the pages that both the browser and the page builder (tools/n24/build.mjs) use. No document here, only text.
// when(iso) is given by the side that uses it: the browser writes the reader's own time, the builder a plain date.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  star: '<path d="M12 4l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.6l-5.1 2.8L8 13.8 3.8 9.9l5.7-.7z"/>', chat: '<path d="M4 5.5h16v11H10l-4.5 4v-4H4z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', right: '<path d="M9 5.5l6.5 6.5L9 18.5"/>', left: '<path d="M15 5.5L8.5 12l6.5 6.5"/>',
  share: '<path d="M12 15V4M8 7.5L12 3.5l4 4"/><path d="M6 11.5H5V20h14v-8.5h-1"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', plus: '<path d="M12 5.5v13M5.5 12h13"/>', x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', cal: '<path d="M4 6h16v14H4z"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>', up: '<path d="M12 19V5.5M6 11l6-6 6 6"/>', heart: '<path d="M12 20S4 15.200 4 9.400A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8 2.200C20 15.200 12 20 12 20z"/>', open: '<path d="M13.500 5H19v5.500M19 5l-8.500 8.500M10 6H5v13h13v-5"/>', tg: '<path d="M20.5 4.5L3.5 11.2l5.2 1.9 2 6 3-3.6 4.6 3.4z"/><path d="M8.7 13.1l9-6.2"/>', chart: '<path d="M4 4v15.500h16"/><path d="M8 15l3.500-4.500 3 2.500L20 7"/>'
};
const ico = (n, s = 22) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
// the day in New York as 2026-12-24, in every browser (some write the "en-CA" date with slashes)
const nyDay = (d = new Date()) => new Date(d).toLocaleDateString('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/^(\d+)\/(\d+)\/(\d+).*$/, '$3-$1-$2');
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const usd = v => v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US') : v >= 1 ? '$' + v.toFixed(2) : '$' + v.toFixed(4);
const signed = (v, d) => { const a = Math.abs(v).toFixed(d); return (Number(a) ? v < 0 ? '−' : '+' : '') + a + '%'; }; // the sign belongs to the number that is shown: never "−0.0%"
const chg = v => v == null || isNaN(v) ? '' : signed(v, Math.abs(v) < 0.1 ? 2 : 1);
const dir = v => Math.abs(v) < .005 ? '' : v < 0 ? 'down' : 'up';
const NAMES = { NVDA: 'Nvidia', AAPL: 'Apple', TSLA: 'Tesla', MSFT: 'Microsoft', AMZN: 'Amazon', META: 'Meta', GOOGL: 'Google', AMD: 'AMD', NFLX: 'Netflix', INTC: 'Intel', AVGO: 'Broadcom', TSM: 'TSMC', ORCL: 'Oracle', PLTR: 'Palantir', COIN: 'Coinbase', MSTR: 'Strategy', JPM: 'JPMorgan', GS: 'Goldman Sachs', BA: 'Boeing', DIS: 'Disney', WMT: 'Walmart', MU: 'Micron', SMCI: 'Super Micro', ARM: 'Arm', ANT: 'Anthropic', SPCX: 'SpaceX', NKE: 'Nike', UBER: 'Uber', GM: 'General Motors', HOOD: 'Robinhood', ASML: 'ASML', MRVL: 'Marvell', LLY: 'Eli Lilly', NVO: 'Novo Nordisk', XOM: 'Exxon', CVX: 'Chevron', KO: 'Coca-Cola', COST: 'Costco', CRM: 'Salesforce', BABA: 'Alibaba', DELL: 'Dell', QCOM: 'Qualcomm', RTX: 'RTX', LMT: 'Lockheed Martin', BTC: 'Bitcoin', ETH: 'Ether', SOL: 'Solana', XRP: 'XRP', DOGE: 'Dogecoin', BNB: 'BNB', SPY: 'S&P 500', QQQ: 'Nasdaq 100', USO: 'Oil fund USO', BNO: 'Brent oil fund', GLD: 'Gold fund GLD', SLV: 'Silver fund SLV', TLT: 'US bond fund TLT', BAC: 'Bank of America', C: 'Citigroup', IBM: 'IBM', CRWV: 'CoreWeave', WLFI: 'World Liberty', SNDK: 'Sandisk', WDC: 'Western Digital', NBIS: 'Nebius', LRCX: 'Lam Research', AMAT: 'Applied Materials', KLAC: 'KLA', MP: 'MP Materials', USAR: 'USA Rare Earth', CRML: 'Critical Metals', RCL: 'Royal Caribbean', CCL: 'Carnival', NCLH: 'Norwegian Cruise Line', AAL: 'American Airlines', DAL: 'Delta Air Lines', UAL: 'United Airlines', UNH: 'UnitedHealth', ADBE: 'Adobe', ACN: 'Accenture', PEP: 'PepsiCo', MCD: "McDonald's", SBUX: 'Starbucks', FDX: 'FedEx', TXN: 'Texas Instruments', MA: 'Mastercard', V: 'Visa', PYPL: 'PayPal', CSCO: 'Cisco', HD: 'Home Depot', JNJ: 'Johnson & Johnson', RKLB: 'Rocket Lab', RDDT: 'Reddit', CLF: 'Cleveland-Cliffs' };
// texts written for traders, in words everybody knows
const clear = t => String(t || '').replace(/\bE?-?mini\s+/gi, '').replace(/\bNQ\b/g, 'Nasdaq').replace(/\bES\b/g, 'S&P 500').replace(/\bRTY\b/g, 'Russell 2000').replace(/\bYM\b/g, 'Dow').replace(/\bMag(?:nificent)? 7\b/g, 'big 7 tech stocks').replace(/\bspecs\b/g, 'speculators').replace(/\bMOC\b/g, 'closing').replace(/\bMOO\b/g, 'opening').replace(/([-−+]?)\$([\d,.]+)\s?m\b/g, (_, s, n) => { const v = parseFloat(n.replace(/,/g, '')); return (s ? s.replace('-', '−') + '\u2060' : '') + '$' + (v >= 1000 ? (v / 1000).toFixed(1) + ' billion' : v + ' million'); }).replace(/([-−+]?)\$([\d,.]+)\s?b\b/g, (_, s, n) => (s ? s.replace('-', '−') + '\u2060' : '') + '$' + n + ' billion').replace(/\brisk-off\b/g, 'caution').replace(/\brisk appetite\b/g, 'willingness to take risk').replace(/Nasdaq 100 100/g, 'Nasdaq 100').replace(/(^|(?:[a-z]{3}|[\d%)"”’])(?<!\b(?:approx|Corp|Sept|Prof|Capt|Gov|Sen|Rep|Gen|Col))[.!?]["”’]?\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase()); // not behind "U.S.", "vs." or "a.m."
const quo = t => (String(t).match(/"/g) || []).length % 2 ? t + '"' : t;
// names of US numbers as the calendar source writes them, in plain words (the same list as calnames.ts in the bot; every name stands in the dictionaries)
// "ADP Non-Farm Employment Change" of Wednesday is not the jobs report of Friday (1 Jan 2027)
const NUMS = [[/core pce/i, 'Core inflation (PCE)'], [/pce/i, 'Inflation (PCE)'], [/core cpi/i, 'Core inflation (CPI)'], [/cpi/i, 'Inflation (CPI)'], [/gdp price/i, 'Prices in the economy (GDP)'], [/gdp/i, 'Economic growth (GDP)'], [/\badp\b/i, 'Private jobs added (ADP)'], [/productivity/i, 'Worker productivity'], [/unit labor costs|employment cost/i, 'Labor costs'], [/challenger/i, 'Job cuts announced by US companies'], [/non-?farm|payroll/i, 'Jobs added'], [/unemployment rate/i, 'Unemployment rate'], [/unemployment claims|jobless claims/i, 'New jobless claims'], [/average hourly/i, 'Hourly pay'], [/core retail/i, 'Retail sales without cars'], [/retail sales/i, 'Retail sales'], [/ism manu\w* prices/i, 'Prices paid by US factories (ISM)'], [/ism serv\w* prices/i, 'Prices paid by US service companies (ISM)'], [/ism manu/i, 'Factory activity (ISM)'], [/ism (?:serv|non-manu)/i, 'Services activity (ISM)'], [/core ppi/i, 'Core producer prices'], [/ppi/i, 'Producer prices'], [/federal funds/i, 'Fed interest rate'], [/fomc statement/i, 'Fed statement'], [/fomc press/i, 'Fed press conference'], [/fomc economic proj/i, 'New Fed forecasts'], [/fomc meeting|meeting minutes/i, 'Fed meeting minutes'], [/(?:fed chair|powell|warsh)\b.*(?:speaks|testifies)/i, 'Fed chair speaks'], [/(?:fomc member|fed governor|\bfed ).*(?:speaks|testifies)/i, 'Fed official speaks'], [/president .*speaks/i, 'US president speaks'], [/jolts/i, 'Job openings'], [/consumer confidence/i, 'Consumer confidence'], [/inflation expectations/i, 'Inflation US consumers expect in a year'], [/michigan|uom|sentiment/i, 'Consumer mood'], [/new home/i, 'New homes sold'], [/existing home/i, 'Homes sold'], [/pending home/i, 'Home contracts signed, change in a month'], [/core durable/i, 'Durable goods orders without transport'], [/durable/i, 'Durable goods orders'], [/crude oil inv/i, 'Oil stocks'], [/building permits|housing starts/i, 'US housing numbers'], [/goods trade balance/i, 'Trade balance in goods'], [/^trade balance/i, 'Trade balance'], [/(?:final|flash) manu\w* pmi/i, 'Factory activity (S&P PMI)'], [/(?:final|flash) serv\w* pmi/i, 'Services activity (S&P PMI)'], [/chicago pmi|empire state|philly fed|richmond/i, 'US business survey'], [/bond auction/i, 'US government bond sale'], [/factory orders/i, 'Factory orders'], [/construction spending/i, 'Construction spending'], [/import prices/i, 'Import prices'], [/industrial production/i, 'Industrial production'], [/personal income/i, 'Personal income'], [/(?:personal|consumer) spending/i, 'Consumer spending'], [/wholesale inventories/i, 'Wholesale inventories'], [/business inventories/i, 'Business inventories'], [/cs composite|case-?shiller/i, 'Home prices in 20 big US cities in a year'], [/\bhpi\b|house price/i, 'Home prices'], [/natural gas storage/i, 'Natural gas stocks in a week'], [/capacity utilization/i, 'How much of US factories is in use']];
const numName = t => { const h = NUMS.find(x => x[0].test(t)); return !h ? t : / in a |costs$/.test(h[1]) && !/unit labor/i.test(t) ? h[1] : h[1] + (/m\/m|\bmom\b/i.test(t) ? ' in a month' : /y\/y|\byoy\b/i.test(t) ? ' in a year' : /q\/q|\bqoq\b/i.test(t) ? ', yearly pace' : ''); };
// the numbers that move the market: red in the small week, on the same days as in the calendar
const numBig = t => /^(?!.*(?:\bADP\b|Productivity))(?:.*(?:Non-?Farm|\bCPI\b|\bPCE\b|\bPPI\b|Retail Sales|Federal Funds|FOMC Statement|FOMC Press|(?:Fed Chair|Powell|Warsh)\b.*(?:Speaks|Testifies))|Unemployment Rate|Average Hourly Earnings)/i.test(t);
const storyUrl = id => BASE + '/story.html?id=' + id;
// ---- longer stories (articles)
const CAT = { markets: 'Markets', fed: 'Central banks', geopolitics: 'World', energy: 'Energy', crypto: 'Crypto', other: 'News' }, artUrl = s => BASE + '/articles/' + encodeURIComponent(s) + '.html';
// photos come from Wikimedia in fixed widths: a small one for lists, a larger one for the page
// a story without a photo gets a tile with the sign of its topic
const SIGN = { markets: '<path d="M5 20V11M12 20V5M19 20v-6"/>', fed: '<path d="M4 9.5L12 5l8 4.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16"/>', geopolitics: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.600 2.600 3.600 5.400 3.600 8.500s-1 5.900-3.600 8.500c-2.600-2.600-3.600-5.400-3.600-8.500s1-5.900 3.600-8.500z"/>', energy: '<path d="M12 3.500c3.600 4.400 6 7.300 6 10.700a6 6 0 0 1-12 0c0-3.400 2.400-6.300 6-10.700z"/>', crypto: '<circle cx="12" cy="12" r="8.500"/><path d="M10 8h3a2 2 0 0 1 0 4h-3zM10 12h3.600a2 2 0 0 1 0 4H10zM10 7v10"/>', tech: '<path d="M7 7h10v10H7zM10 3.500V7M14 3.500V7M10 17v3.500M14 17v3.500M3.500 10H7M3.500 14H7M17 10h3.500M17 14h3.500"/>', other: '<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 12.500h8M8 16h5"/>' };
const photo = (u, w) => /\/thumb\/.*\/\d+px-/.test(u) ? u.replace(/\/\d+px-/, '/' + w + 'px-') : u, artImg = (a, w) => photo(a.image_url, w);
const picHtml = (a, big) => `<a class="pic${big ? ' big' : ''}" href="${artUrl(a.slug)}">${a.image_url ? `<img src="${esc(artImg(a, big ? 960 : 500))}" alt="" loading="${big ? 'eager' : 'lazy'}" width="640" height="360">` : `<span class="ph sign" aria-hidden="true"><svg class="i" viewBox="0 0 24 24">${SIGN[a.category] || SIGN.other}</svg></span>`}<span class="in"><span class="kick"><b>${esc(CAT[a.category] || 'News')}</b>, ${when(a.created_at)}</span><b class="t">${esc(quo(a.title))}</b>${a.dek ? `<span class="d">${esc(a.dek)}</span>` : ''}</span></a>`;
// ---- days as small boxes: red = a day that can move markets, a lighter box = other dates, stripes = no trading. b: { n, mo (the first day of a month carries its name: "Jan 1"), big, some, shut, over, today, off, go (a button), names }
const dayBox = b => `<${b.go ? `button type="button" data-go="${b.go}"` : 'span'} class="db${['big', 'some', 'shut', 'over', 'today', 'off'].map(k => b[k] ? ' ' + k : '').join('')}"><b${b.mo ? ' class="mo"' : ''}>${b.mo ? b.mo + ' ' : ''}${b.n}</b>${(b.names || []).map(x => `<span class="sr">${esc(x)}</span>`).join('')}</${b.go ? 'button' : 'span'}>`;
// how large funds stand on a scale of the last 52 weeks: the four markets of the week ahead (the full list: cftc.js)
const FUNDS = [['209742', 'Nasdaq 100'], ['13874A', 'S&P 500'], ['124603', 'Dow 30'], ['239742', 'Small US companies']];
function fundsHtml(r) {
  let d = r && r.data; if (typeof d === 'string') try { d = JSON.parse(d); } catch { d = null; } const l = FUNDS.map(([c, n]) => [n, ((d && d.markets) || []).find(m => m.code === c)]).filter(x => x[1] && x[1].index52w != null); if (l.length < 2) return '';
  return `<div class="card fnd">${l.map(([n, m]) => `<div class="hold"><div class="h1"><b>${esc(n)}</b><span class="${m.net >= 0 ? 'up' : 'down'}">${m.net >= 0 ? 'Bet on a rise' : 'Bet on a fall'}</span></div><div class="scale" role="img" aria-label="${m.index52w} of 100 in the last 52 weeks"><i style="left:${m.index52w}%"></i></div></div>`).join('')}<p class="note">The mark on each line shows where the position stands compared with the last 52 weeks.</p></div>`;
}
// ---- closing and opening orders as bars
function ordersHtml(r) {
  const v = [['S&P 500', r.sp500], ['Nasdaq 100', r.nasdaq], ['Dow 30', r.dow30], ['Big 7 tech', r.mag7]].filter(x => x[1] != null).map(([n, x]) => [n, Number(x)]), hi = Math.max(1, ...v.map(x => x[1])), lo = Math.max(1, ...v.map(x => -x[1])), left = v.some(x => x[1] < 0) ? Math.min(45, Math.max(14, 100 * lo / (lo + hi))) : 3, right = v.some(x => x[1] > 0) ? 100 - left : 3, z = v.some(x => x[1] > 0) ? left : 97;
  const m = x => (x < 0 ? '−' : '+') + '$' + (Math.abs(x) >= 1000 ? (Math.abs(x) / 1000).toFixed(1) + 'B' : Math.abs(x) + 'M');
  return `<div class="bars wait">${v.map(([n, x]) => `<div class="bar"><span>${esc(n)}</span><span class="trk" style="--z:calc(${z}% - 1px)"><i style="${x < 0 ? `right:${100 - z}%;width:${z * -x / lo}%;transform-origin:right;background:var(--down)` : `left:${z}%;width:${(100 - z) * x / hi}%;transform-origin:left;background:var(--up)`}"></i></span><b class="${dir(x)}">${m(x)}</b></div>`).join('')}</div>`;
}
function ordersTitle(r) {
  const v = [r.sp500, r.nasdaq, r.dow30, r.mag7].map(Number).filter(x => isFinite(x)), up = v.filter(x => x > 0).length, d = new Date(r.created_at), et = d.toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long' }), today = nyDay(d) === nyDay();
  return `${today ? 'Today' : et}'s ${r.type === 'MOO' ? 'open' : 'close'}: ${up >= v.length * .7 ? 'more buyers than sellers' : up <= v.length * .3 ? 'more sellers than buyers' : 'buyers and sellers in balance'}`;
}
// the text that came with the orders: it begins with the same numbers as the bars, and may end in the middle of a sentence
const orderWords = r => { let s = String(r.claude_analysis || '').split(/\n\s*\n/).slice(1).join(' ').trim(); if (s && !/[.!?]$/.test(s)) { const e = Math.max(s.lastIndexOf('. '), s.lastIndexOf('! '), s.lastIndexOf('? ')); s = e > 80 ? s.slice(0, e + 1) : s; } return clear(s) || orderSimple(r); };
const listOf = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
function orderSimple(r) { const v = [['S&P 500', r.sp500], ['Nasdaq 100', r.nasdaq], ['Dow 30', r.dow30], ['Big 7 tech', r.mag7]].map(([n, x]) => [n, Number(x) || 0]), up = v.filter(x => x[1] > 0), dn = v.filter(x => x[1] < 0), hi = Math.max(...v.map(x => Math.abs(x[1]))), at = r.type === 'MOO' ? 'the opening price' : 'the closing price'; return (!dn.length ? `Buyers were ahead everywhere at ${at}. ` : !up.length ? `Sellers were ahead everywhere at ${at}. ` : `Buyers were ahead in ${listOf(up.map(x => x[0]))}, sellers in ${listOf(dn.map(x => x[0]))}. `) + (hi >= 1000 ? 'More than a billion dollars is enough to move the price.' : hi < 100 ? 'The amounts are small and hardly move anything.' : 'The amounts are ordinary.'); }
// every trading day with the newest opening and closing numbers, and the rows of the table with all days
const bellDays = all => { const by = new Map(); for (const r of all) { const d = nyDay(new Date(r.created_at)), x = by.get(d) || { d }; if (!x[r.type]) x[r.type] = r; by.set(d, x); } return [...by.values()].sort((a, b) => a.d < b.d ? 1 : -1); };
const bellSum = v => v == null || v === '' ? '–' : (Number(v) < 0 ? '−' : '+') + '$' + (Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toFixed(1) + 'B' : Math.abs(v) + 'M');
const bellRows = l => `<div class="tr th"><span>S&amp;P 500</span><span>Opening</span><span>Closing</span></div>` + l.map(x => `<a class="tr" href="${BASE}/data/imbalance/${x.d}.html"><span>${new Date(x.d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>${['MOO', 'MOC'].map(t => x[t] ? `<b class="${dir(Number(x[t].sp500))}">${bellSum(x[t].sp500)}</b>` : '<b>–</b>').join('')}</a>`).join('');
// ---- one article, from the way back to its sources
const nyDate = (iso, o = { month: 'long', day: 'numeric', year: 'numeric' }) => new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York', ...o });
const crumbHtml = (h, t) => `<a class="crumb" href="${BASE}${h}"><svg class="i" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5.5L8.5 12l6.5 6.5"/></svg>${t}</a>`;
const refs = t => esc(t).replace(/\s*\[\[([\d,]+)\]\]/g, (_, l) => '<sup>' + l.split(',').map(n => `<a href="#src-${n}" aria-label="Source ${n}">${n}</a>`).join(' ') + '</sup>'), srcName = (t, u) => { try { t = decodeURIComponent(t); } catch {} // some sources come with the words of their address or of their menu instead of a title
  if (/^[a-z-]+\//.test(t) || /(?:\b(?:Newsletters?|Events?|Podcasts?|Videos?|Menu|Home|Subscribe|Log ?in|Sign ?in|Search|Cookies?)\b\W*){3,}/i.test(t)) { let p = ''; try { p = decodeURIComponent(new URL(u).pathname).split('/').filter(x => /[a-z]+-[a-z]+-[a-z]+/.test(x)).pop() || ''; } catch {} t = (p || t.replace(/^(?:[a-z-]+\/)+/, '')).replace(/\.\w{2,5}$/, '').replace(/[-_]+/g, ' ').replace(/ \w*\d{5,}\w*$/, '').trim(); t = t.charAt(0).toUpperCase() + t.slice(1); }
  return t || host(u); },
  host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
// the pictures of our posts on X in the article (28 Dec 2026, Marian: "Myslím že ich môžeš nahrávať na web ku článkom"). They are part of the page and no photo of a card, so a
// phone can read them and every language gets them in its own words. f = { after: the paragraph they stand behind (1 = the first), cap, parts: [map | table | bars | big] }
const figSign = t => /^[+]/.test(t) && !/^\+0(?:\.0+)?%?$/.test(t) ? ' class="up"' : /^[−-]\d/.test(t) ? ' class="down"' : '', figPct = v => Math.max(0, Math.min(100, Number(v) || 0));
const figPart = {
  map: p => `<div class="fmap"><img src="${BASE}/pics/${esc(String(p.src).replace(/[^\w.-]/g, ''))}" alt="" width="${Number(p.w) || 600}" height="${Number(p.h) || 384}" loading="lazy" decoding="async">${(p.places || []).map(x => `<span style="left:${figPct(x.x)}%;top:${figPct(x.y)}%">${esc(x.t)}</span>`).join('')}${(p.pins || []).map(x => `<b style="left:${figPct(x.x)}%;top:${figPct(x.y)}%"><i></i>${esc(x.t)}</b>`).join('')}</div>`,
  table: p => `<div class="fbox"><table><thead><tr><td></td>${(p.cols || []).map(c => `<th scope="col">${esc(c[0])}${c[1] ? `<small>${esc(c[1])}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${(p.rows || []).map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(v => `<td${figSign(v)}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  bars: p => { const hi = Math.max(1, ...(p.rows || []).map(r => Number(r[1]) || 0)); return `<div class="fbox"><p class="ft">${esc(p.title)}</p>${(p.rows || []).map(r => `<div class="fbar"><span>${esc(r[0])}</span><i><u style="width:${figPct(Number(r[1]) / hi * 100)}%"></u></i><b>${esc(r[2])}</b></div>`).join('')}</div>`; },
  days: p => `<div class="fbox fdays">${(p.rows || []).map(r => `<div><div><p class="fd">${esc(r[0])}</p><p>${esc(r[1])}</p></div><dl>${(p.cols || []).map((c, i) => `<div><dt>${esc(c)}</dt><dd${figSign(r[i + 2])}>${esc(r[i + 2])}</dd></div>`).join('')}</dl></div>`).join('')}</div>`,
  big: p => `<div class="fbox fbig"><p class="ft">${esc(p.title)}</p><b${figSign(p.value)}>${esc(p.value)}</b><p>${esc(p.text)}</p></div>`,
};
const figHtml = f => { const l = (f.parts || []).filter(p => figPart[p.k]).map(p => figPart[p.k](p)); return l.length ? `<figure class="figs${l.length > 1 ? ' two' : ''}">${l.join('')}${f.cap ? `<figcaption>${esc(f.cap)}</figcaption>` : ''}</figure>` : ''; };
function articleHtml(a) {
  const src = a.sources || [], cap = a.image_url ? `Photo: ${esc(a.image_credit || 'Unknown author')}, <a href="${esc(a.image_page)}" target="_blank" rel="noopener">Wikimedia Commons</a>, ${a.image_license_url ? `<a href="${esc(a.image_license_url)}" target="_blank" rel="noopener">${esc(a.image_license)}</a>` : esc(a.image_license || '')}. For illustration.` : '';
  return `<div class="intro">${crumbHtml('/articles.html', 'Longer stories')}<p class="kick"><b>${esc(CAT[a.category] || 'News')}</b>, <time datetime="${esc(a.created_at)}">${nyDate(a.created_at)}</time></p><h1>${esc(quo(a.title))}</h1>${a.dek ? `<p class="lede">${esc(a.dek)}</p>` : ''}</div>
${a.image_url ? `<figure class="fig"><img src="${esc(artImg(a, 1280))}" alt="Photo for illustration" width="1200" height="675" fetchpriority="high"><figcaption>${cap}</figcaption></figure>` : ''}<div class="prose">${(a.body || []).map((p, i) => `<p>${refs(p)}</p>${(a.figures || []).filter(f => f.after === i + 1).map(figHtml).join('')}`).join('')}</div>
<section id="follow" data-t="${esc(a.tickers || '')}"></section><div class="acts"><button type="button" class="btn quiet" id="copy">${ico('link', 20)}Copy link</button><button type="button" class="btn quiet" id="send">${ico('share', 20)}Share</button></div>${askHtml('all')}<section id="talk"></section>
${src.length ? `<section class="qa"><div><details id="sources"><summary>Sources (${src.length})</summary><ol class="num">${src.map((s, i) => `<li id="src-${i + 1}"><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow" translate="no">${esc(srcName(s.title, s.url))}</a> <small translate="no">${esc(host(s.url))}</small></li>`).join('')}</ol></details></div></section>` : ''}
<p class="note">News and information only, not financial advice. Our articles are written with the help of AI from confirmed reports and checked against the sources above.</p><section id="next"></section>`;
}
// ---- one company with its results. t: how the time is written, has: it has a page of its own, side: what stands on the right
const firm = n => n.replace(/,?\s+(Inc\.?|Incorporated|Corporation|Corp\.?|Company|Co\.|Ltd\.?|Limited|plc|N\.V\.|S\.A\.|Holdings?|Group)(?=$|[\s,])\.?/gi, '').replace(/[,.\s]+$/, '');
const erPart = (n, r) => r ? `<p class="lt"><b>${n} ${esc(r.actual)}</b>, expected ${esc(r.est)}, <span class="${r.beat === 'beat' ? 'up' : r.beat === 'miss' ? 'down' : ''}">${r.beat === 'beat' ? 'better' : r.beat === 'miss' ? 'worse' : 'as expected'}</span></p>` : '';
function erRow(e, t, has, side) {
  const r = e.result, m = e.move, done = r || m;
  return `<article class="ev"><time datetime="${esc(e.date)}">${done ? `<small>${MO[Number(e.date.slice(5, 7)) - 1]} ${Number(e.date.slice(8))}</small>` : t}</time><div><h3>${has ? `<a class="pl2" href="${BASE}/ticker/${esc(e.symbol)}.html" translate="no">${esc(firm(e.name))}</a>` : `<span translate="no">${esc(firm(e.name))}</span>`} <span class="sy">${esc(e.symbol)}</span></h3>${r ? erPart('Profit', r.eps) + erPart('Sales', r.rev) : e.epsForecast && !done ? `<p class="lt">Expected profit: ${esc(e.epsForecast)} a share</p>` : e.epsForecast && done ? `<p class="lt">Expected profit was ${esc(e.epsForecast)} a share</p>` : ''}${m ? `<p class="lt">The share: <b class="${dir(m.pct)}">${chg(m.pct)}</b> ${esc({ 'first day': 'on the first day', 'after hours': 'after the bell', 'pre-market': 'before the bell' }[m.label] || m.label || '')}</p>` : ''}${r && r.id ? `<a class="link sm2" href="${storyUrl(r.id)}">All numbers</a>` : ''}</div>${side || '<span></span>'}</article>`;
}
// ---- what a reader can take along from a page: our bot sends it to him, or he follows us on X. 28 Dec: the first ad brought 153 readers, each read one page and left,
// because there was nothing to press. The first word: the topics of our Telegram bot, empty = the channel with everything
const ASK = {
  all: ['', 'Get the headlines on your phone', 'Every headline on Telegram, in English. Or only what you pick, in your language. Free, seconds after it breaks.', 'Join Telegram'],
  data: ['data|fed', 'Get these numbers seconds after they are out', 'US numbers and Fed news as a message, with what was expected. Free, in your language.', 'Send me US numbers on Telegram'],
  week: ['week|data|fed', 'Get the next outlook and these numbers', 'The outlook every Sunday, US numbers and Fed news seconds after they are out. Free, in your language.', 'Get it on Telegram'],
  bell: ['imbalance', 'Get these numbers every trading day', 'One message at the open and one before the close, with what it means. Free, in your language.', 'Get it on Telegram'],
  funds: ['funds', 'Get the next report as a message', 'Twice a week, in plain words: what big funds bought and sold. Free, in your language.', 'Get it on Telegram'],
  five: ['five', 'Get the five stories every evening', 'One message a day with what mattered and why. Free, in your language.', 'Get it on Telegram'],
  crypto: ['crypto', 'Get crypto news as a message', 'News about Bitcoin and Ether, and sharp moves with the likely reason. Free, in your language.', 'Get it on Telegram']
};
const followX = `<a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/follow?screen_name=InstantNews73">Follow us on X</a>`;
const askHtml = (k, cls = '') => { const [terms, h, p, b] = ASK[k]; return `<section class="card ask${cls ? ' ' + cls : ''}"><h2 class="s">${h}</h2><p class="note">${p}</p><div class="acts stack">${terms ? `<button type="button" class="btn go" data-tgterms="${terms}">${ico('tg', 20)}${b}</button>` : `<a class="btn go" target="_blank" rel="noopener" href="https://t.me/FastestNewsFeed">${ico('tg', 20)}${b}</a>`}${followX}</div>${terms ? '' : `<a class="link" href="${BASE}/alerts.html">Only my picks, in my language</a>`}</section>`; };
// ---- the five stories of an evening: brief.html draws them; the page builder (tools/build.mjs) writes the same lists into the page and gives every evening a page of its own,
// so that search engines and AI assistants can read them (28 Dec)
// the small picture beside a story: a map with its country (mini.js draws it), or the sign of its topic
const TSIGN = { World: 'geopolitics', Crypto: 'crypto', Energy: 'energy', Fed: 'fed', 'Central banks': 'fed', Tech: 'tech', Stocks: 'markets', Markets: 'markets', Economy: 'markets', Earnings: 'markets', Bonds: 'markets', 'US data': 'markets', Data: 'markets' };
const fivePic = i => { const all = i.places || [], abroad = all.filter(p => p !== 'United States'), pl = abroad.length ? abroad : TSIGN[i.topic] && !/geopolitics|energy/.test(TSIGN[i.topic]) ? [] : all; return pl.length ? `<canvas class="fp" data-p="${esc(pl.join('|'))}" aria-hidden="true"></canvas>` : `<span class="fp" aria-hidden="true"><svg class="i" viewBox="0 0 24 24">${SIGN[TSIGN[i.topic] || 'other']}</svg></span>`; };
const fiveList = (d, pics = true) => `<ol class="five${pics ? ' pics' : ''}">${d.items.map(i => `<li>${pics ? fivePic(i) : ''}<div><h3>${i.id ? `<a href="${storyUrl(i.id)}">${esc(i.title)}</a>` : esc(i.title)}</h3>${i.note ? `<p class="note" style="font-size:15px;color:var(--ink3)">${esc(i.note)}</p>` : ''}<p class="note" style="font-size:16px">${esc(i.text)}</p></div></li>`).join('')}</ol>`;
const fiveDay = d => new Date(d.at).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric' }), FIVE_FROM = '2026-12-17'; // since then every story has its reason in whole sentences
// own = the list in English that a reader in another language gets only until the translated one is here
const fiveOlder = (rest, own = '') => rest.length ? `<h2 class="s">Earlier days</h2><div>${rest.map(d => `<details><summary>${fiveDay(d)}</summary>${fiveList(d).replace('<ol ', '<ol ' + own)}${d.at.slice(0, 10) >= FIVE_FROM ? `<p><a class="link" href="${BASE}/brief/${d.at.slice(0, 10)}.html">This day on a page of its own</a></p>` : ''}</details>`).join('')}</div>` : '';
/*shared:end*/
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 980px)');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const bolt = '<span class="bolt"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2L4.5 13.5h6L9.5 22l9-12h-6z"/></svg></span>';

// ---- time: always the reader's own
// English readers in America, Canada, India or Australia read "9:30 PM"; everybody else 21:30. The pages about US numbers did so already (29 Dec 2026)
const H12 = document.documentElement.lang === 'en' && /^h1[12]$/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle || ''); if (H12) document.documentElement.dataset.h12 = '';
const pad = n => String(n).padStart(2, '0'), clock12 = (h, m) => (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'), hm = d => H12 ? clock12(d.getHours(), pad(d.getMinutes())) : pad(d.getHours()) + ':' + pad(d.getMinutes());
const dayNo = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; // the calendar day alone: noon in London is half a day, and on the weekends when the clocks change two days had the same number
const longDay = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
function when(iso) { const d = new Date(iso), n = dayNo(new Date()) - dayNo(d); return n === 0 ? 'today ' + hm(d) : n === 1 ? 'yesterday ' + hm(d) : n > 1 && n < 7 ? WD[d.getDay()] + ' ' + hm(d) : MO[d.getMonth()] + ' ' + d.getDate(); }
const shortDay = d => { const n = dayNo(new Date()) - dayNo(d); return n === 0 ? hm(d) : n > 0 && n < 7 ? WD[d.getDay()] : MO[d.getMonth()] + ' ' + d.getDate(); };
const dayName = d => { const n = dayNo(d) - dayNo(new Date()); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : longDay(d); };

// ---- data
async function get(path, opt) {
  const r = await fetch(API + (window.TR ? TR.path(path) : path), { cache: 'no-store', ...opt }); let j = null; try { j = await r.json(); } catch {}
  if (!r.ok || !j || !j.success) { const e = new Error((j && j.error) || 'HTTP ' + r.status); e.status = r.status; throw e; }
  if (window.TR && j.tr) TR.add(j.tr); return j; // headlines come with their translation (tr.js)
}
// the last answer is shown at once when a page opens again, the fresh one replaces it
const mem = { read(k, max = 6e5) { try { const x = JSON.parse(sessionStorage.getItem('n:' + k)), d = x && Date.now() - x.t < max ? x.d : null; if (d && d.tr && window.TR) TR.add(d.tr); return d; } catch { return null; } }, write(k, d) { try { sessionStorage.setItem('n:' + k, JSON.stringify({ t: Date.now(), d })); } catch {} } };
async function show(path, draw, onFail) { const old = mem.read(path); if (old) draw(old, true); try { const j = await get(path); mem.write(path, j); draw(j, false); return j; } catch (e) { if (!old && onFail) onFail(e); return null; } }
// new headlines are pushed to the open page the moment they go out; a hidden tab lets go of the line and catches up when shown again
const Live = (() => {
  const subs = new Set(), ups = new Set(); let es = null, up = false, sleep = 0, wait = 0;
  const say = v => { up = v; ups.forEach(f => f(v)); }, fire = n => { clearTimeout(wait); wait = setTimeout(() => subs.forEach(f => f(n)), 150); };
  function open() {
    if (es || !('EventSource' in window)) return;
    es = new EventSource(API + '/api/stream'); es.onopen = () => say(true);
    es.onerror = () => { say(false); if (es && es.readyState === 2) { es = null; setTimeout(() => { if (!document.hidden && subs.size) open(); }, 15e3); } };
    for (const t of ['news', 'imbalance']) es.addEventListener(t, e => { let n = {}; try { n = JSON.parse(e.data); } catch {} fire({ ...n, type: t }); });
  }
  document.addEventListener('visibilitychange', () => { clearTimeout(sleep); if (document.hidden) sleep = setTimeout(() => { if (es) es.close(); es = null; say(false); }, 12e4); else if (subs.size) { open(); fire(null); } });
  // a page kept by the browser for the Back button lets go of the line and takes it again when it returns
  addEventListener('pagehide', () => { if (es) es.close(); es = null; up = false; }); addEventListener('pageshow', e => { if (e.persisted && subs.size) { open(); fire(null); } });
  return { on(f) { subs.add(f); open(); }, state(f) { ups.add(f); f(up); }, get up() { return up; } };
})();
function every(fn, ms) { let last = Date.now(); setInterval(() => { if (document.hidden || Date.now() - last < ms - 60) return; last = Date.now(); fn(); }, Math.min(ms, 5e3)); }

// ---- light and dark: as the phone is set, until the reader taps the button
const sys = matchMedia('(prefers-color-scheme: light)');
const theme = () => document.documentElement.dataset.theme;
function paintTheme(t) {
  document.documentElement.dataset.theme = t; const m = $('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#fbfbfa' : '#0b0b0d';
  for (const b of $$('[data-theme-btn]')) b.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  const cur = store.get('in_theme', 'auto'); for (const b of $$('[data-theme-set]')) b.setAttribute('aria-pressed', String(b.dataset.themeSet === cur));
  document.dispatchEvent(new CustomEvent('theme'));
}
// the new colours open in a circle from the button
function setTheme(t, from) {
  if (t === theme()) return paintTheme(t);
  const root = document.documentElement;
  if (!document.startViewTransition || calm.matches || !from) { root.classList.add('theming'); paintTheme(t); setTimeout(() => root.classList.remove('theming'), 50); return; }
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theming');
  const vt = document.startViewTransition(() => paintTheme(t));
  vt.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(.3,.6,.3,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  vt.finished.finally(() => root.classList.remove('theming'));
}
// a page change that is interrupted (a quick second tap, a turned phone) is not an error
for (const t of ['pageswap', 'pagereveal']) addEventListener(t, e => { const v = e.viewTransition; if (!v) return; v.ready.catch(() => {}); v.finished.catch(() => {}); if (t === 'pagereveal') comeBack(); });
// back from a story: its headline glides to its place in the list
function comeBack() { let u = ''; try { u = navigation.activation.from.url; } catch { return; } const id = (u.match(/story\.html\?id=(\d+)/) || [])[1]; if (!id || $('#h')) return; const a = $$(`a[href="${storyUrl(id)}"]`).find(x => { const r = x.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < innerHeight; }); for (const e of $$('[data-vt]')) { e.style.viewTransitionName = ''; e.removeAttribute('data-vt'); } if (a) { a.style.viewTransitionName = 'headline'; a.dataset.vt = 1; } }
sys.addEventListener('change', () => { if (store.get('in_theme', 'auto') === 'auto') setTheme(sys.matches ? 'light' : 'dark'); });
window.addEventListener('storage', e => { if (e.key === 'in_theme') { const v = store.get('in_theme', 'auto'); setTheme(v === 'auto' ? (sys.matches ? 'light' : 'dark') : v); } });

// ---- small things
let toastT = 0;
function toast(msg) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = msg; requestAnimationFrame(() => t.classList.add('show')); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3400); }
async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = 0; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok; } }
async function share(id, title) { const url = SHARE + id; if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url }); } catch {} return; } toast(await copy(url) ? 'Link copied.' : 'Could not copy the link.'); }
function sheet(html, label) {
  const d = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-label', label); d.innerHTML = '<div class="in">' + html + '</div>'; document.body.append(d);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}
const MOOD = v => v < 25 ? 'Very fearful' : v < 45 ? 'Fearful' : v < 56 ? 'Calm' : v < 76 ? 'Greedy' : 'Very greedy';
const seen = (el, fn) => { if (!el) return; if (!('IntersectionObserver' in window)) return fn(); const o = new IntersectionObserver(x => { if (x.some(i => i.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: .25 }); o.observe(el); };

// ---- prices: they flash softly in green or red when they change
let MKT = null; const mktSubs = new Set();
function onMarkets(f) { mktSubs.add(f); if (MKT) f(MKT); }
function flash(el, v) { const old = Number(el.dataset.v); el.dataset.v = v; if (!old || old === v || !isFinite(old)) return; el.classList.remove('tick', 'u', 'd'); void el.offsetWidth; el.classList.add('tick', v > old ? 'u' : 'd'); }
function paintStrip(m) {
  const s = $('.strip'); if (!s) return; const ix = k => (m.indices || []).find(x => x.sym === k), co = k => (m.coins || []).find(x => x.sym === k);
  const put = (k, val, ch, raw) => { const c = $(`[data-mk="${k}"]`, s); if (!c) return; $('b', c).textContent = val; const l = c.lastElementChild; l.textContent = ch[0]; l.className = ch[1]; if (raw) flash(c, raw); };
  for (const [k, x] of [['nq', ix('NQ')], ['sp', ix('S&P')]]) x ? put(k, Math.round(x.price).toLocaleString('en-US'), [chg(x.change24h), dir(x.change24h)], x.price) : $(`[data-mk="${k}"] b`, s).textContent === '\u00a0' && put(k, '–', ['', '']);
  for (const [k, sym] of [['btc', 'BTC'], ['eth', 'ETH'], ['sol', 'SOL']]) { const x = co(sym); if (x) put(k, usd(x.price), [chg(x.change24h), dir(x.change24h)], x.price); }
  if (m.oil) put('oil', usd(m.oil.price), [chg(m.oil.change24h), dir(m.oil.change24h)], m.oil.price); else if ($('[data-mk="oil"] b', s)?.textContent === '\u00a0') put('oil', '–', ['', '']);
  if (m.fearGreed) put('mood', m.fearGreed.value + ' / 100', [MOOD(m.fearGreed.value), m.fearGreed.value < 45 ? 'down' : m.fearGreed.value > 55 ? 'up' : '']);
}
async function loadMarkets() { await show('/api/markets', j => { MKT = j.data; paintStrip(MKT); mktSubs.forEach(f => f(MKT)); }); }

// ---- what the reader follows (the same list as on the watchlist page, plus topics and words)
const TOPICS = { fed: 'Fed', data: 'US data', oil: 'Oil', crypto: 'Crypto', earnings: 'Earnings', geopolitics: 'World politics', moves: 'Sharp moves', alerts: 'Big news', brief: 'Morning brief', movers: 'Movers before the open', imbalance: 'MOO and MOC', five: 'The day in five stories', week: 'The week ahead', funds: 'What big funds hold' };
const COINS = new Set(['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'BNB']);
const Picks = {
  get() { const t = store.get('in_watchlist', []), w = store.get('in_topics', []); return [...(Array.isArray(t) ? t : []).filter(x => /^[A-Z]{1,5}$/.test(x)).map(x => '$' + x), ...(Array.isArray(w) ? w : []).filter(x => typeof x === 'string' && x)]; },
  set(list) { store.set('in_watchlist', list.filter(x => x[0] === '$').map(x => x.slice(1)).slice(0, 20)); store.set('in_topics', list.filter(x => x[0] !== '$').slice(0, 20)); document.dispatchEvent(new CustomEvent('picks')); },
  has(x) { return this.get().some(y => y.toLowerCase() === x.toLowerCase()); },
  add(x) { const l = this.get(); if (l.length >= 25) { toast('25 is the most you can follow.'); return false; } if (!this.has(x)) this.set([...l, x]); return true; },
  drop(x) { this.set(this.get().filter(y => y.toLowerCase() !== x.toLowerCase())); },
  // "nvidia", "$nvda", "Fed", "rare earths" → what we store
  parse(s) { s = s.trim().replace(/^[#@]/, ''); if (!s) return null; const low = s.replace(/^\$/, '').toLowerCase(), by = Object.entries(NAMES).find(([, n]) => n.toLowerCase() === low); if (by) return '$' + by[0]; if (low === 'ethereum') return '$ETH'; if (low === 'google' || low === 'alphabet') return '$GOOGL'; const tp = Object.entries(TOPICS).find(([k, n]) => k === low || n.toLowerCase() === low || window.TR && TR.say(n).toLowerCase() === low); if (tp) return tp[0]; if (/^\$[a-z]{1,5}$/i.test(s) || /^[A-Z]{2,5}$/.test(s) || NAMES[s.toUpperCase()]) return '$' + low.toUpperCase(); return /^[\p{L}\p{N}][\p{L}\p{N} &.'-]{1,30}$/u.test(s) ? s : null; },
  label(x) { return x[0] === '$' ? NAMES[x.slice(1)] || x.slice(1) : TOPICS[x.toLowerCase()] || x[0].toUpperCase() + x.slice(1); }
};

// ---- notifications on this device (web push, big news only)
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function pushState() { if (!pushOk()) return 'no'; if (Notification.permission === 'denied') return 'denied'; const r = await navigator.serviceWorker.getRegistration('/'), s = r && await r.pushManager.getSubscription(); return s ? 'on' : 'off'; }
const bytes = b => Uint8Array.from(atob((b + '='.repeat((4 - b.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const post = (p, b) => fetch(API + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
const pushTerms = () => store.get('in_push_picks', false) ? Picks.get() : [];
// the picks changed: this device is told apart only by its own notification address
async function syncPush() { if (await pushState().catch(() => 'no') !== 'on') return; const r = await navigator.serviceWorker.getRegistration('/'), s = await r.pushManager.getSubscription(); if (s && (await post('/api/push/terms', { endpoint: s.endpoint, terms: pushTerms(), lang: langNow }).catch(() => ({}))).ok) store.set('in_push_lang', langNow); }
async function setPush(on) {
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' }); await navigator.serviceWorker.ready; const cur = await reg.pushManager.getSubscription();
  if (!on) { if (cur) { await post('/api/push/unsubscribe', { endpoint: cur.endpoint }).catch(() => {}); await cur.unsubscribe(); } return 'off'; }
  if (cur) return 'on'; if (await Notification.requestPermission() !== 'granted') return 'denied';
  const { key } = await fetch(API + '/api/push/key').then(r => r.json()), sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  if (!(await post('/api/push/subscribe', { subscription: sub.toJSON(), terms: pushTerms(), lang: langNow })).ok) throw new Error('subscribe'); store.set('in_push_lang', langNow); return 'on';
}

// ---- one headline in a list
// the story page can draw its headline before any answer arrives (and the headline glides over from the list)
function carry(a) { const id = Number(new URL(a.href, location).searchParams.get('id')); if (!id) return; const h = a.closest('[data-k]'); try { sessionStorage.setItem('n:go', JSON.stringify({ id, title: window.TR ? TR.orig(a) : a.textContent, tr: window.TR ? a.textContent : '', kick: h ? h.dataset.k : '', at: h ? h.dataset.at : '', geo: !!h && 'g' in h.dataset })); } catch {} for (const e of $$('[data-vt]')) { e.style.viewTransitionName = ''; e.removeAttribute('data-vt'); } a.style.viewTransitionName = 'headline'; a.dataset.vt = 1; }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href*="/story.html?id="]'); if (a && !e.metaKey && !e.ctrlKey) carry(a); });
let QUOTES = {};
// price and change of the day for tickers: { NVDA: { price, pct } }
async function quotesOf(list) { const d = (await get('/api/quotes?t=' + list.slice(0, 20).join(','))).data || {}, o = {}; for (const k in d) if (d[k] && d[k].price != null) o[k] = { price: d[k].price, pct: d[k].chg ?? d[k].pct }; return o; }
const tag = t => { const c = COINS.has(t) && MKT ? (MKT.coins || []).find(x => x.sym === t) : null, q = c ? { pct: c.change24h } : QUOTES[t]; return `<a class="tk" data-tk="${esc(t)}" href="${BASE}/watchlist.html?add=${esc(t)}" title="Follow ${esc(NAMES[t] || t)}">${esc(NAMES[t] || t)}${q && q.pct != null ? ` <span class="${dir(q.pct)}">${chg(q.pct)}</span>` : ''}</a>`; };
function rowHtml(i, open, isNew, col) {
  const d = new Date(i.at), more = i.more || [];
  return `<article class="row${isNew ? ' new' : ''}" data-id="${i.id}" data-k="${esc(i.topic)}" data-at="${i.at}"${i.geo ? ' data-g' : ''}><time datetime="${i.at}" title="${esc(longDay(d) + ', ' + hm(d))}">${col ? col(d) : hm(d)}</time><div><h3><a href="${storyUrl(i.id)}">${esc(i.title)}</a></h3>` +
    `<div class="meta">${i.big ? '<span class="bn">Big news</span>' : ''}<span>${esc(i.topic)}</span>${i.note ? `<span>${esc(i.note)}</span>` : ''}${(i.tickers || []).map(tag).join('')}${more.length ? `<button type="button" class="mr" aria-expanded="${open}">${open ? 'Show less' : more.length + ' more on this'}</button>` : ''}</div>` +
    (more.length ? `<div class="box${open ? ' open' : ''}"><ul>${more.slice(0, 20).map(m => `<li><a href="${storyUrl(m.id)}">${esc(m.title)}</a>${m.note ? `<small>${esc(m.note)}</small>` : ''}</li>`).join('')}</ul></div>` : '') + '</div></article>';
}
const opened = new Set();
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.mr'); if (!b) return; const r = b.closest('.row'), x = $('.box', r), on = !x.classList.contains('open'), n = $$('li', x).length; x.classList.toggle('open', on); b.setAttribute('aria-expanded', on); b.textContent = on ? 'Show less' : n + ' more on this'; const id = Number(r.dataset.id); on ? opened.add(id) : opened.delete(id); });
function daysHtml(items, fresh = new Set()) { let day = null, h = ''; for (const i of items) { const n = dayNo(new Date(i.at)); if (n !== day) { if (day !== null || n !== dayNo(new Date())) h += `<div class="day">${dayName(new Date(i.at))}</div>`; day = n; } h += rowHtml(i, opened.has(i.id), fresh.has(i.id)); } return h; }
const waitRows = n => Array.from({ length: n }, (_, i) => `<div class="row" aria-hidden="true"><span class="sk" style="width:38px;height:18px"></span><div><span class="sk" style="width:${92 - (i % 3) * 12}%;height:20px"></span><span class="sk" style="width:${40 + (i % 2) * 14}%;height:15px;margin-top:9px"></span></div></div>`).join('');
async function loadQuotes(list) {
  const t = [...new Set(list)].filter(x => !COINS.has(x)).slice(0, 20); if (!t.length) return; try { Object.assign(QUOTES, await quotesOf(t)); } catch { return; }
  for (const a of $$('[data-tk]')) { const n = document.createElement('div'); n.innerHTML = tag(a.dataset.tk); if (a.innerHTML !== n.firstChild.innerHTML) a.innerHTML = n.firstChild.innerHTML; }
}

// buttons to follow the tickers and words of a story
function followHtml(l) { const name = x => Picks.label(Picks.parse(x) || x).toLowerCase(), f = l.filter((x, i) => l.findIndex(y => name(y) === name(x)) === i).slice(0, 4); return f.length ? `<h2 class="s">Follow this story</h2><div class="chips wrap">${f.map(x => { const p = Picks.parse(x) || x, on = Picks.has(p); return `<button type="button" class="chip" data-p="${esc(p)}" aria-pressed="${on}">${ico(on ? 'check' : 'plus', 17)}${esc(Picks.label(p))}</button>`; }).join('')}</div>` : ''; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.chip[data-p]'); if (!b) return; const p = b.dataset.p, on = !Picks.has(p); if (on ? !Picks.add(p) : (Picks.drop(p), false)) return; b.setAttribute('aria-pressed', on); $('svg', b).outerHTML = ico(on ? 'check' : 'plus', 17); toast(on ? Picks.label(p) + ' is on your list.' : Picks.label(p) + ' is off your list.'); });
document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-copy]'); if (b) toast(await copy(b.dataset.copy) ? 'Copied.' : 'Could not copy.'); });

// ---- reminders for coming events
const EVT = {};
function remind(id) {
  const e = EVT[id]; if (!e) return; const d = new Date(e.at), z = x => new Date(x).toISOString().replace(/[-:]|\.\d{3}/g, ''), day = e.day.replace(/-/g, ''), next = new Date(Date.parse(e.day + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + (e.allDay ? day + '/' + next : z(d) + '/' + z(+d + 9e5)) + '&details=' + encodeURIComponent(e.text + '\n' + SITE + '/calendar.html');
  const topic = e.kind === 'earnings' ? 'earnings' : e.kind === 'fed' ? 'fed' : e.kind === 'data' ? 'data' : '';
  const s = sheet(`<h2 class="s">${esc(e.title)}</h2><p class="note">${e.allDay ? dayName(new Date(e.day + 'T12:00:00')) : dayName(d) + ', ' + hm(d) + ' your time'}</p><a class="btn go" href="${API}/api/event.ics?id=${encodeURIComponent(e.id)}" ${isIOS ? '' : 'download'}>${ico('cal', 20)}Add to my calendar</a><a class="btn" target="_blank" rel="noopener" href="${esc(g)}">Add to Google Calendar</a>${topic ? `<button type="button" class="btn" data-tgtopic="${topic}">${ico('tg', 20)}${topic === 'earnings' ? 'Send me earnings on Telegram' : topic === 'fed' ? 'Send me Fed news on Telegram' : 'Send me the number on Telegram'}</button>` : ''}<button type="button" class="link" data-close>Close</button>`, 'Reminder');
  const b = $('[data-tgtopic]', s); if (b) b.onclick = () => toTelegram([topic], b);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-remind]'); if (b) remind(b.dataset.remind); });
// buttons that send one topic to our Telegram bot
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tgterms]'); if (b) toTelegram(b.dataset.tgterms.split('|'), b); });
async function toTelegram(terms, btn) {
  // somebody with an account stays here: it goes on his list and our bot, which knows him, writes to him
  if (Me.authed()) { btn.disabled = true; if (terms.every(x => Picks.has(x) || Picks.add(x))) await Me.news(true); btn.disabled = false; return; }
  btn.disabled = true; try { const r = await fetch(API + '/api/follow-preset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ terms, lang: langNow }) }).then(x => x.json()); if (!r.url) throw 0; location.href = r.url; } catch { toast('Telegram could not be opened. Try again in a moment.'); } finally { btn.disabled = false; }
}
// times written by the page builder become the reader's own
// times in the text of the questions and answers ("the opening bell at 9:30 in New York")
if (H12) for (const p of document.querySelectorAll('.qa p')) for (const w = document.createTreeWalker(p, 4); w.nextNode();) w.currentNode.data = w.currentNode.data.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b(?!:| ?(?:[AP]M|UTC))/g, (_, h, m) => clock12(+h, m));
function localTimes(root = document) { for (const t of $$('time[data-w]', root)) { const d = new Date(t.dateTime), w = t.dataset.w; if (!isNaN(d)) t.textContent = w === 'when' ? when(t.dateTime) : w === 'hm' ? hm(d) + ' your time' : shortDay(d); } }
const cdText = ms => { let s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400); s %= 86400; const t = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); return d ? `${d} ${d === 1 ? 'day' : 'days'} ${t}` : t; };
// "15:30", for company results "before 15:30" or "after 22:00" (the exact minute is never known)
function evTime(e) { const d = new Date(e.at); if (e.allDay) return e.kind === 'earnings' ? 'Any time' : 'All day'; if (e.kind !== 'earnings') return hm(d); const b = /^Before/.test(e.text), r = new Date(Math.round(+d / 9e5) * 9e5); return `<small>${b ? 'before' : 'after'}</small>${hm(r)}`; }

const grow = el => seen($('.bars', el), () => requestAnimationFrame(() => $('.bars', el).classList.remove('wait')));

// ---- language: as the phone or computer is set, until the reader picks another one. The words themselves are put in by tr.js
const LANGS = {"en":"English","sk":"Slovenčina","cs":"Čeština","de":"Deutsch","es":"Español","fr":"Français","id":"Bahasa Indonesia","it":"Italiano","ja":"日本語","ko":"한국어","hu":"Magyar","nl":"Nederlands","pl":"Polski","pt":"Português","ro":"Română","tr":"Türkçe","uk":"Українська","vi":"Tiếng Việt","zh":"简体中文","zh-TW":"繁體中文"}, langNow = document.documentElement.dataset.tr || 'en';
function setLang(l) { store.set('in_tongue', l); store.del('in_lang'); try { sessionStorage.removeItem('in_lang'); for (const k of Object.keys(sessionStorage)) if (k.startsWith('n:')) sessionStorage.removeItem(k); } catch {} const { alt, alts } = document.documentElement.dataset; if (alt != null && alts.split(' ').includes(l)) return location.assign(BASE + (l === 'en' ? '' : '/' + l) + alt); const u = new URL(location.href); if (!u.searchParams.has('lang')) return location.reload(); u.searchParams.delete('lang'); location.replace(u); }
function openLang() {
  const d = sheet(`<h2 class="s">Language</h2><p class="note">We write in English. Other languages are translated automatically. Alerts on this device come in the same language.</p><div class="langs" translate="no">${Object.entries(LANGS).map(([k, n]) => `<button type="button" lang="${k}" data-l="${k}" aria-pressed="${k === langNow}">${ico('check', 20)}<span>${n}</span></button>`).join('')}</div><button type="button" class="link" data-close>Close</button>`, 'Language');
  d.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l === langNow) d.close(); else setLang(b.dataset.l); });
}
for (const b of $$('[data-langs] [translate=no]')) b.textContent = LANGS[langNow] || 'English';
// the pages about US numbers have an address of their own in every language
if (["sk","cs","de","es","fr","id","it","ja","ko","hu","nl","pl","pt","ro","tr","uk","vi","zh","zh-TW"].includes(langNow) && !document.documentElement.dataset.fix) for (const a of $$(`a[href^="${BASE}/numbers/"]`)) a.href = BASE + '/' + langNow + a.getAttribute('href').slice(BASE.length);
// notifications come in the language of the website: when it has changed since they were switched on, our server is told
if (pushOk() && Notification.permission === 'granted' && !('lk' in document.documentElement.dataset) && store.get('in_push_lang', 'en') !== langNow) setTimeout(syncPush, 2500); // not for the language of a link
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-langs],[data-lang-en],[data-trbar]'); if (!t) return; if (t.hasAttribute('data-langs')) openLang(); else if (t.hasAttribute('data-lang-en')) setLang('en'); else { store.set('in_trbar', 3); t.closest('.trbar').remove(); } });

// ---- search
function openSearch() {
  const d = document.createElement('dialog'); d.className = 'find'; d.setAttribute('aria-label', 'Search headlines');
  d.innerHTML = `<div class="in"><div class="top"><label class="field">${ico('search', 21)}<input type="search" placeholder="Search headlines" aria-label="Search headlines" autocomplete="off" enterkeyhint="search"></label><button type="button" class="ib" aria-label="Close search" data-close>${ico('x')}</button></div><div class="res" aria-live="polite"><p class="note" style="margin-bottom:12px">Try a company, a country or a topic.</p><div class="chips wrap">${['Nvidia', 'Bitcoin', 'Oil', 'China', 'Fed', 'Inflation', 'Tariffs'].map(x => `<button type="button" class="chip" data-q="${x}">${x}</button>`).join('')}</div></div></div>`;
  document.body.append(d); d.showModal(); const inp = $('input', d), res = $('.res', d), start = res.innerHTML; inp.focus(); let t = 0, n = 0;
  // in another language ("čína") the server finds out the English words, once the reader has stopped typing
  const run = async sure => { const q = inp.value.trim(), my = ++n; if (q.length < 2) { res.innerHTML = start; return; } res.innerHTML = res.querySelector('.row') ? res.innerHTML : waitRows(4); try { const path = '/api/feed?limit=40&q=' + encodeURIComponent(q); let j = await get(path + (sure && window.TR ? '&full=1' : '')); if (my !== n) return; const paint = j => { res.innerHTML = j.data.length ? `<div class="rows">${j.data.map(i => rowHtml(i, false, false, shortDay)).join('')}</div>` : `<p class="empty">Nothing about “${esc(q)}” yet. Try a shorter word.</p>`; }; if (j.data.length || !j.learn) paint(j); if (j.learn && !sure) { await new Promise(r => setTimeout(r, j.data.length ? 1100 : 650)); if (my !== n) return; const f = await get(path + '&full=1').catch(() => null); if (my === n) paint(f || j); } } catch { if (my === n) res.innerHTML = '<p class="empty">Search is not answering. Try again in a moment.</p>'; } };
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => run(), 260); }); inp.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); d.close(); } if (e.key === 'Enter') { clearTimeout(t); run(true); inp.blur(); } });
  d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); const q = e.target.closest('[data-q]'); if (q) { inp.value = q.dataset.q; run(); } }); d.addEventListener('close', () => d.remove());
}

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-theme-btn],[data-theme-set],[data-search]'); if (!t) return;
  if (t.hasAttribute('data-search')) return openSearch();
  if (t.dataset.themeSet) { const v = t.dataset.themeSet; if (v === 'auto') store.del('in_theme'); else store.set('in_theme', v); return setTheme(v === 'auto' ? (sys.matches ? 'light' : 'dark') : v, t); }
  const to = theme() === 'light' ? 'dark' : 'light'; // back to what the phone says = follow the phone again
  if (to === (sys.matches ? 'light' : 'dark')) store.del('in_theme'); else store.set('in_theme', to); setTheme(to, t);
});
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !$('dialog[open]')) { e.preventDefault(); openSearch(); } });
// only a reader who comes from an ad of ours on X that needs it (its link says utm_source=x-ad) gets a question about X's pixel (xad.js); everybody else loads none of it. X puts twclid behind the link of every ad: that alone asks nobody (29 Dec)
if (self === top) try { if (/[?&]utm_source=x-ad(?:&|$)/.test(location.search)) sessionStorage.setItem('n:xad', 1); if (sessionStorage.getItem('n:xad') || $('#x-ad-now')) { const s = document.createElement('script'), me = $('script[src*="/app/n.js"]'); s.src = (me ? me.src : BASE + '/app/n.js').replace('/app/n.js', '/app/xad.js'); document.body.append(s); } } catch {}
// how often each page is opened: the path, the domain the reader came from and the language of the page. No cookies, nothing about the reader.
if (COUNT && location.hostname === 'instantnews24.net' && !navigator.webdriver) try { const p = location.pathname.replace(/\.html$/, '') || '/', utm = (new URLSearchParams(location.search).get('utm_source') || '').slice(0, 40); let from = utm ? (utm.includes('.') ? utm : utm + '.utm') : ''; if (!from && document.referrer) { const h = new URL(document.referrer).hostname; if (h !== location.hostname) from = h; } const url = API + '/api/hit?p=' + encodeURIComponent(p) + (from ? '&r=' + encodeURIComponent(from) : '') + (langNow === 'en' ? '' : '&l=' + langNow); navigator.sendBeacon ? navigator.sendBeacon(url) : fetch(url, { method: 'POST', keepalive: true }); } catch {}
localTimes(); try { sessionStorage.setItem('n:in', 1); } catch {}
paintTheme(theme() || 'dark');
if ($('.strip')) { loadMarkets(); every(loadMarkets, 6e4); }

// ---- account: log in with Telegram, on every page (26 Dec 2026). No password: the reader says yes in our bot and this page waits for it.
// What he follows lives in the account, so it is the same on the phone, on the computer and in the messages of the bot.
// The key of the login stays in this browser until he logs out; there are no cookies. (build.ts joins this file to n.js)
const Me = (() => {
  const root = document.documentElement, subs = new Set(), sync = () => store.get('in_sync', null) || {}, line = l => [...l.filter(x => x[0] === '$'), ...l.filter(x => x[0] !== '$')].join('|');
  let ses = store.get('in_session', null), box = null, link = null, tapped = false, timer = 0, up = 0, quiet = false;
  const authed = () => !!(ses && ses.token), user = () => (ses && ses.user) || { name: '' }, letter = () => ([...(user().name || '?').trim()][0] || '?').toUpperCase();
  function mark() {
    if (authed()) { root.dataset.me = ''; root.style.setProperty('--me', JSON.stringify(letter())); } else delete root.dataset.me;
    for (const b of $$('.me')) b.setAttribute('aria-label', authed() ? 'Your account' : 'Log in with Telegram');
    for (const e of $$('[data-me-name]')) e.textContent = user().name;
    for (const i of $$('[data-tgnews]')) i.checked = !!sync().tg;
  }
  const keep = s => { ses = s; if (s) store.set('in_session', s); else { store.del('in_session'); store.del('in_sync'); } mark(); subs.forEach(f => f()); };
  async function call(path, method = 'GET', body, last) {
    const headers = {}, tok = ses && ses.token; if (body) headers['content-type'] = 'application/json'; if (tok) headers.authorization = 'Bearer ' + tok;
    const r = await fetch(API + path, { method, headers, keepalive: !!last, body: body ? JSON.stringify(body) : undefined }), j = await r.json().catch(() => ({}));
    if (r.status === 401 && tok && ses && ses.token === tok) keep(null); // logged out somewhere else, or the account is gone
    if (!r.ok || j.success === false) { const e = new Error(j.error === 'login' ? 'Log in first.' : j.error && j.error !== 'expired' ? j.error : 'That did not work. Try again in a moment.'); e.status = r.status; throw e; } return j;
  }

  // ---- the list: what is done here goes to the account, what was done elsewhere comes from it
  function take(r) { if (Array.isArray(r.picks) && line(r.picks) !== line(Picks.get())) { quiet = true; Picks.set(r.picks); quiet = false; } store.set('in_sync', { at: r.at, tg: !!r.tg }); mark(); }
  async function push(last) { // merge: the first time after the login, so that nothing is lost on either side
    clearTimeout(up); if (!authed()) return; const l = Picks.get(), r = await call('/api/me', 'POST', { picks: l, ...(sync().merge ? { merge: true } : {}) }, last);
    if (line(l) === line(Picks.get())) take(r); else store.set('in_sync', { at: r.at, tg: !!r.tg, dirty: 1 });
  }
  document.addEventListener('picks', () => { if (quiet || !authed()) return; store.set('in_sync', { ...sync(), dirty: 1 }); clearTimeout(up); up = setTimeout(() => push().catch(() => {}), 700); });
  async function check(now) {
    if (!authed()) return; if (sync().dirty) return push().catch(() => {}); if (!now && mem.read('me', 6e4)) return; mem.write('me', 1);
    try { const r = await call('/api/me'); if (sync().dirty) return; if (!r.picks) { store.set('in_sync', { dirty: 1, merge: 1 }); return push().catch(() => {}); } if (r.at !== sync().at) take(r); else if (!!r.tg !== !!sync().tg) { store.set('in_sync', { at: r.at, tg: !!r.tg }); mark(); } if (r.user.name !== user().name) keep({ token: ses.token, user: r.user }); } catch {}
  }
  // our bot writes about the list, or stops
  async function news(on) {
    if (on && !Picks.get().length) { mark(); toast('Pick something on My list first.'); return false; }
    try { if (sync().dirty) await push(); const r = await call('/api/me', 'POST', { tg: on }); store.set('in_sync', { ...sync(), tg: !!r.tg }); toast(on ? 'Done. Our bot writes to you about your list.' : 'No more messages about your list.'); return true; } catch (e) { toast(e.message); return false; } finally { mark(); }
  }
  const swNews = () => `<label class="sw"><span><b>News about my list on Telegram</b><small>Private messages from our bot, in your language</small></span><input type="checkbox" role="switch" data-tgnews${sync().tg ? ' checked' : ''}></label>`;

  // ---- log in: the button opens our bot, on a computer the phone can read the code instead. This page waits until he has said yes there,
  // also when the phone has thrown it away in the meantime and it loads again.
  const waiting = () => { const p = store.get('in_login', null); return p && Date.now() - p.at < 6e5 ? p : null; };
  async function poll() {
    clearTimeout(timer); const p = waiting(); if (!p || authed() || document.hidden) return;
    try { const j = await call('/api/auth/poll?nonce=' + p.nonce); if (j.token) return done(j); } catch (e) { if (e.status === 410) { store.del('in_login'); if (box) { link = null; say('This link is too old. Tap the button again.'); fresh(); } return; } }
    timer = setTimeout(poll, 2000);
  }
  const say = t => { const p = box && $('#ls', box); if (p) p.textContent = t; };
  async function fresh() {
    try {
      if (!link || Date.now() - link.at > 3e5) { const j = await call('/api/auth/start', 'POST', { lang: langNow }); link = { nonce: j.nonce, url: j.url, at: Date.now() }; }
      if (!box) return; const a = $('#lg', box), q = $('.qr', box); a.href = link.url; a.removeAttribute('aria-disabled');
      if (q) { q.innerHTML = `<img src="${API}/api/auth/qr?nonce=${link.nonce}" width="172" height="172" alt="QR code that opens our bot in Telegram">`; store.set('in_login', { nonce: link.nonce, at: link.at }); poll(); }
    } catch (e) { say(e.message); }
  }
  function login() {
    if (box || authed()) return; const pc = matchMedia('(min-width: 700px) and (pointer: fine)').matches; tapped = false;
    const d = box = sheet(`<div class="lgm"><h2 class="s">Log in with Telegram</h2><ul class="ticks"><li>${ico('star')}<span>One list on your phone and your computer</span></li><li>${ico('bell')}<span>News about it in a private message</span></li><li>${ico('chat')}<span>Likes and comments under stories</span></li></ul><a class="btn go" id="lg"${pc ? ' target="_blank" rel="noopener"' : ''} aria-disabled="true">${ico('tg', 20)}Open Telegram</a><p class="note" id="ls" role="status">Press Start there and then Log in. No password and no e-mail.</p></div>${pc ? '<div class="lgq"><span class="qr"></span><p class="note">Or scan it with your phone</p></div>' : ''}<p class="note lgs">By logging in you accept our <a href="${BASE}/terms.html#comments">rules for comments</a> and our <a href="${BASE}/privacy.html#accounts">privacy policy</a>.</p><button type="button" class="link" data-close>Close</button>`, 'Log in with Telegram');
    if (pc) d.classList.add('two'); fresh();
    d.addEventListener('close', () => { box = null; if (!tapped && !authed()) { clearTimeout(timer); store.del('in_login'); } });
    $('#lg', d).addEventListener('click', e => { if (!link) return e.preventDefault(); tapped = true; store.set('in_login', { nonce: link.nonce, at: link.at }); d.classList.add('wait'); say('We are waiting for you: press Start in Telegram and then Log in.'); clearTimeout(timer); timer = setTimeout(poll, 1500); });
  }
  async function done(j) {
    clearTimeout(timer); store.del('in_login'); link = null; keep({ token: j.token, user: j.user }); const d = box;
    store.set('in_sync', { dirty: 1, merge: 1 }); await push().catch(() => {}); const hello = 'Hello, ' + user().name.replace(/\.$/, '') + '.', n = Picks.get().length;
    if (!d || !d.open) return toast(hello); d.classList.remove('two', 'wait');
    $('.in', d).innerHTML = `<div class="who">${ico('check', 26)}<h2 class="s">${esc(hello)}</h2></div><p class="note">${n ? 'Your list is now in your account. You will find it on every device where you log in.' : 'Now pick what you want to follow. You will find it on every device where you log in.'}</p>${n ? swNews() : ''}${$('#picks') ? '' : `<a class="btn go" href="${BASE}/watchlist.html">${ico('star', 20)}My list</a>`}<button type="button" class="btn" data-close>Done</button>`; const f = $('.btn', d); if (f) f.focus({ preventScroll: true });
  }
  function account() {
    const d = sheet(`<div class="who"><span class="av" aria-hidden="true" translate="no">${esc(letter())}</span><div><h2 class="s" translate="no">${esc(user().name)}</h2><p class="note">Logged in with Telegram</p></div></div><div><a class="lrow" href="${BASE}/watchlist.html">${ico('star', 24)}<span><b>My list</b><small>The same on all your devices</small></span>${ico('right', 20)}</a>${swNews()}</div><div class="nm"><label for="nm">Name under your comments</label><span class="field"><input id="nm" maxlength="30" autocomplete="off" value="${esc(user().name)}"><button type="button" data-a="save">Save</button></span></div><p class="note" role="status"></p><div class="tk2"><button type="button" class="link" data-a="out">Log out</button><button type="button" class="link" data-a="del">Delete my account</button></div><button type="button" class="btn" data-close>Close</button>`, 'Your account'), msg = $('p[role=status]', d);
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a; msg.textContent = '';
      if (k === 'del' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really delete the account, the list in it and all my comments?'; return; }
      b.disabled = true; try {
        if (k === 'save') { const j = await call('/api/me', 'POST', { name: $('#nm', d).value }); keep({ token: ses.token, user: j.user }); $('h2', d).textContent = j.user.name; $('.av', d).textContent = letter(); toast('Your name is saved.'); }
        if (k === 'out') { if (sync().dirty) await push().catch(() => {}); await call('/api/logout', 'POST', {}).catch(() => {}); keep(null); d.close(); toast('You are logged out. The list stays on this device.'); }
        if (k === 'del') { await call('/api/me', 'DELETE'); keep(null); d.close(); toast('Your account is deleted.'); }
      } catch (x) { msg.textContent = x.message; } b.disabled = false;
    });
  }

  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-me-btn]')) authed() ? account() : login(); });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-tgnews]')) news(e.target.checked); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); check(); } else if (authed() && sync().dirty) push(true).catch(() => {}); });
  addEventListener('pageshow', e => { if (e.persisted) { ses = store.get('in_session', null); mark(); poll(); check(); } });
  // another tab of the same browser logged in or out, or changed the list
  addEventListener('storage', e => { if (e.key === 'in_session') { ses = store.get('in_session', null); mark(); subs.forEach(f => f()); } else if (e.key === 'in_sync') mark(); else if (e.key === 'in_topics' || e.key === 'in_watchlist') { quiet = true; document.dispatchEvent(new CustomEvent('picks')); quiet = false; } });
  mark(); poll(); if (authed()) setTimeout(() => check(!!$('#picks')), $('#picks') ? 0 : 1200);
  return { authed, user, call, login, account, news, on: f => subs.add(f) };
})();
