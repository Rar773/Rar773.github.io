// InstantNews in the reader's language (26 Dec 2026). Loaded only when that is not English; the English page stays the original.
// The words of the pages come from tr/<language>.js (window.TR_DICT), headlines and stories from our server together with the data.
// Numbers, days and times are marks in the dictionary: "At {0} your time". {w1} stands for any words, {u1} for what the reader typed.
(() => {
  const root = document.documentElement, lang = root.dataset.tr, D = window.TR_DICT, open = () => { delete root.dataset.trwait; };
  if (!lang || !D) { delete root.dataset.tr; root.lang = 'en'; return open(); }
  const API = 'https://bot-production-77f512be.up.railway.app', M = new Map(), P = [], SKIP = 'script,style,noscript,textarea,code,svg,[translate=no],[data-own]', ATTR = ['aria-label', 'title', 'placeholder', 'alt'];

  // ---- numbers, money, days and times as the reader writes them
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const names = l => [...l, ...l.map(x => x.slice(0, 3))].join('|'), WD = names(DAYS), MO = names(MONTHS), TEN = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
  const RX = new RegExp(['<\\/?\\d+\\/?>|\\{[wu]\\d\\}', 'S&P 500|Nasdaq 100|Dow 30|Russell 2000|[Bb]ig 7|24/7|\\d+-(?:year|week|day|month)', `(?:(${WD}),? )?\\b(${MO}) (\\d{1,2})(?:, (\\d{4}))?(?![\\d%]|[:.]\\d)`, `(${WD}) (\\d{1,2}) (${MO})\\b`, `\\b(${WD})(?=,? \\d{1,2}:\\d\\d)`, `\\b(${MO}) (\\d{4})\\b`, '^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?: (\\d{1,2}))?$', '\\d{1,2}:\\d{2}(?::\\d{2})?(?: ?[AP]M\\b)?', '[-+−]?\\u2060?\\$\\d[\\d,]*(?:\\.\\d+)?(?: (?:thousand|million|billion|trillion)\\b|[KMBT]\\b)?', '[-+−]?\\d[\\d,]*(?:\\.\\d+)?(?:%| (?:million|billion|trillion)\\b)?'].map(x => `(?:${x})`).join('|'), 'g');
  const sep = (() => { const p = new Intl.NumberFormat(lang, { useGrouping: true }).formatToParts(1234567.8), v = t => (p.find(x => x.type === t) || {}).value || ''; return { ',': v('group'), '.': v('decimal') }; })();
  const like = (sample, n) => sample.replace(/\d+(?:[.,]\d+)?/, () => n), pct = new Intl.NumberFormat(lang, { style: 'percent' }).format(.5), usd = new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(5);
  const num = s => s.replace(/[.,]/g, c => sep[c]);
  const big = (n, w, money) => { const dec = (n.split('.')[1] || '').length; return new Intl.NumberFormat(lang, { notation: 'compact', compactDisplay: w.length > 1 ? 'long' : 'short', minimumFractionDigits: 0, maximumFractionDigits: Math.max(dec, 1) + (/^(?:ja|ko|zh|hi)/.test(lang) ? 1 : 0), ...(money ? { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } : {}) }).format(parseFloat(n.replace(/,/g, '')) * TEN[w]); };
  const ix = (l, x) => l.findIndex(y => y.slice(0, 3) === x.slice(0, 3)), first = t => lang === 'fr' ? t.replace(/(^|\s)1(?= \p{L})/u, '$11er') : lang === 'pt' ? t.replace(/(^|\s)1(?= de )/, '$11º') : t, one = (o, d) => first(new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...o }).format(d)); // "1er janvier", "1º de janeiro"
  function dayOf(wd, mo, d, y) { const m = ix(MONTHS, mo), now = new Date().getUTCFullYear(); let year = Number(y) || now; if (!y && wd) year = [now, now + 1, now - 1].find(x => new Date(Date.UTC(x, m, d)).getUTCDay() === ix(DAYS, wd)) ?? now; return one({ day: 'numeric', month: mo.length > 3 || mo === 'May' && wd && wd.length > 3 ? 'long' : 'short', ...(wd ? { weekday: wd.length > 3 ? 'long' : 'short' } : {}), ...(y ? { year: 'numeric' } : {}) }, new Date(Date.UTC(year, m, d, 12))); }
  const short = wd => one({ weekday: wd.length > 3 ? 'long' : 'short' }, new Date(Date.UTC(2026, 10, 1 + ix(DAYS, wd), 12))), weekday = wd => short(wd) + (wd.length > 3 ? '' : lang === 'ja' ? '曜' : lang === 'ko' ? '요일' : ''); // 1 Nov 2026 was a Sunday; "日" alone says little, so "日曜" and "일요일"
  function local(s, a) {
    if (a[1]) return dayOf(a[0], a[1], a[2], a[3]); if (a[5]) return dayOf(a[4], a[6], a[5]); if (a[7]) return weekday(a[7]); if (a[8]) return one({ month: 'long', year: 'numeric' }, new Date(Date.UTC(Number(a[9]), ix(MONTHS, a[8]), 5))); if (a[10]) return !a[11] ? weekday(a[10]) : /^(?:ja|ko)$/.test(lang) ? `${a[11]}(${short(a[10])})` : short(a[10]) + ' ' + a[11] + (/^(?:sk|cs|de|hu)$/.test(lang) ? '.' : '');
    let m; if (m = s.match(/^(\d{1,2})(:\d{2}(?::\d{2})?)(?: ?([AP])M)?$/)) return m[3] ? (m[1] % 12 + (m[3] === 'P' ? 12 : 0)) + m[2] : s;
    m = s.match(/^([-+−]?)\u2060?(\$?)([\d.,]+?)([.,]?)(%?)(?: ?(thousand|million|billion|trillion|[KMBT]))?$/); if (!m) return s; const [, sign, cur, n, tail, p, w] = m, k = sign === '-' ? '−' : sign;
    return k + (w ? big(n, w, cur) : cur ? like(usd, num(n)) : p ? like(pct, num(n)) : /^\d+$/.test(n) ? n : num(n)) + tail;
  }
  // "Up 3% since Thu 14:05" → ["Up {0} since {1} {2}", [the three as marks]]
  function norm(s) {
    const v = []; const k = s.replace(RX, (x, ...a) => {
      if (x[0] === '<' || x[0] === '{' || /^(?:S&P|Nas|Dow|Rus|[Bb]ig|24\/7|\d+-[a-z])/.test(x)) return x; const at = a[12], before = s[at - 1] || '', after = s[at + x.length] || '';
      if (/^\d/.test(x) && /[\p{L}\d.]/u.test(before) || /^[-+−]/.test(x) && /[\p{L}\d]/u.test(before) || /[\d%]$/.test(x) && /[\p{L}\d]/u.test(after)) return x;
      const end = (x.match(/[.,]$/) || [''])[0], y = end ? x.slice(0, -1) : x; v.push({ s: y, a }); return `{${v.length - 1}}` + end;
    }); return [k, v];
  }
  // "January 26 to 27, 2027"
  const RANGE = new RegExp(`^(${MO}) (\\d{1,2}) to (?:(${MO}) )?(\\d{1,2}), (\\d{4})$`), range = m => /^(?:ja|zh)/.test(lang) ? `${m[5]}年${ix(MONTHS, m[1]) + 1}月${m[2]}日${lang === 'ja' ? '～' : '至'}${m[3] ? ix(MONTHS, m[3]) + 1 + '月' : ''}${m[4]}日` : new Intl.DateTimeFormat(lang, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).formatRange(new Date(Date.UTC(m[5], ix(MONTHS, m[1]), m[2], 12)), new Date(Date.UTC(m[5], ix(MONTHS, m[3] || m[1]), m[4], 12)));
  // {0~ de}: the word stands there only when the number carries a word ("2,07 millions de barils", but "828 000 barils")
  const fill = (t, v) => t.replace(/\{(\d+)(?:~([^}]*))?\}/g, (_, i, w) => { const x = v[i] ? local(v[i].s, v[i].a) : ''; return w && /\p{L}{3}/u.test(x) ? x + w : x; }), raw = (t, v) => t.replace(/\{(\d+)\}/g, (_, i) => v[i] ? v[i].s : '');

  // a text of nothing but days, times and numbers: "Thu, 15:30" is "木曜 15:30", and Vietnamese puts the time first
  const clock = x => /^\d{1,2}:\d\d/.test(x.s), bare = (k, v) => /^(?:ja|ko|zh)/.test(lang) ? k.replace(/\}, \{(\d+)\}/g, (x, i) => clock(v[i]) ? `} {${i}}` : x).replace(/^, /, lang === 'ko' ? ', ' : lang === 'ja' ? '、' : '，')
    : lang === 'vi' ? k.replace(/\{(\d+)\} \{(\d+)\}/, (x, a, b) => v[a].a[7] && clock(v[b]) ? `{${b}} {${a}}` : x) : k;

  // ---- one text
  // {w1} takes words we know or a name ("Nvidia", "Bank of America"); anything else only where the rest of the text can be nothing but ours
  const SAFE = /: |[“|<]|your list\.$|^Globe showing|'s (?:open|close):/, NAME = /^\(?[\p{Lu}\d$][\p{L}\d.&'’/-]*\)?(?: (?:\(?[\p{Lu}\d&$][\p{L}\d.&'’/-]*\)?|of|de)){0,4}$/u, INDEX = /^(?:S&P 500|Nasdaq 100|Dow 30)$/;
  for (const k in D) if (/\{[wu]\d\}/.test(k)) { const w = []; P.push([new RegExp('^' + k.split(/(\{[wu]\d\})/).map(x => /^\{[wu]\d\}$/.test(x) ? (w.push(x), '(.+?)') : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$'), w, D[k], k.replace(/\{[wu]\d\}/g, '').length, SAFE.test(k), !/[A-Za-z]{4}/.test(k)]); }
  P.sort((a, b) => b[3] - a[3]);
  // "50 000" and a single letter with its word ("v USA") never stand on two lines
  // "{w1} 现报" keeps its space next to "Nvidia", but not next to "比特币"
  const CJK = /^(?:ja|zh)/.test(lang), LONE = /^(?:sk|cs|pl|uk)$/.test(lang) && /(^|[\s\u00a0(„"«])([aikosuvzAIKOSUVZwWаіоузвйАІОУЗВ]) (?=\S)/g, firm = t => { if (lang === 'fr') t = t.replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0'); if (CJK) t = t.replace(/([\u3040-\u30ff\u3400-\u9fff]) (?=[\u3040-\u30ff\u3400-\u9fff])/g, '$1'); t = t.replace(/(\d) (?=\d{3}(?!\d)|[%$€])/g, '$1\u00a0'); return LONE ? t.replace(LONE, '$1$2\u00a0').replace(LONE, '$1$2\u00a0') : t; };
  const cache = new Map(), need = new Set(), asked = new Set(); let missing = window.TR_MISS;
  const words = s => (s.replace(/<[^>]*>|\{[^}]*\}/g, ' ').match(/[A-Za-z][A-Za-z'’-]+/g) || []).length;
  function tr(s) { // → { t: the text, part: some words inside are still English } or null
    if (cache.has(s)) return cache.get(s); let r = null; let g = s.match(RANGE); const [k, v] = D[s] != null ? [s, []] : norm(s), own = D[s] ?? (g ? range(g) : v.length && D[k] != null ? fill(D[k], v) : null), x = own ?? M.get(s) ?? (/^[A-Z][a-z]/.test(s) ? M.get(s[0].toLowerCase() + s.slice(1)) : null), later = []; // the words of the page were checked, so they go first, also with other numbers in them
    if (x != null) r = { t: x }; else {
      if (v.length && !/[A-Za-z]/.test(k.replace(/<[^>]*>/g, ''))) r = { t: fill(bare(k, v), v) };
      else for (const [rx, w, out, , safe, bare] of P) { const m = k.match(rx); if (!m) continue; let part = false, odd = false; const t = out.replace(/\{[wu]\d\}/g, y => { const p = m[w.indexOf(y) + 1]; if (y[1] === 'u') return raw(p, v); if (/^\{\d+\}$/.test(p)) return p; const q = raw(p, v); if (DAYS.includes(q)) return weekday(q); const z = q === s ? null : tr(q); if (z) { part ||= z.part; return z.t; } if (bare ? !INDEX.test(q) : words(q) && !NAME.test(q)) { if (!safe) odd = true; else { part = true; if (words(q) > 1) later.push(q); } } return q; }); if (odd) { later.length = 0; continue; } later.forEach(ask); r = { t: fill(t, v).replace(/(\p{L})\.\.(?=\s|$)/u, '$1.'), part }; break; }
    }
    if (r && /^[A-Z]/.test(s) && /^\p{Ll}/u.test(r.t)) { r.low = firm(r.t); r.t = r.t[0].toLocaleUpperCase(lang) + r.t.slice(1); } // a sentence begins with a big letter if the English one does
    if (r) r.t = firm(r.t);
    if (!r || !r.part) cache.set(s, r); return r;
  }

  // ---- the page: every text that appears is put into the reader's language before it is painted
  const SRC = new WeakMap(), OUT = new WeakMap(), PART = new Set(), tidy = s => s.replace(/\s+/g, ' ').trim();
  function text(n) {
    const s = n.data; if (OUT.get(n) === s || !/[A-Za-z0-9]/.test(s)) return; const core = tidy(s), r = tr(core); if (!r) return miss(core, n);
    const p = r.low && (n.previousSibling || n.parentElement.previousSibling); // "Markets, <time>Monday, December 28</time>": after a comma "pondelok", not "Pondelok"
    put(n, s.match(/^\s*/)[0] + (p && p.nodeType === 3 && /,\s*$/.test(p.data) ? r.low : r.t) + s.match(/\s*$/)[0], s, r.part);
  }
  function put(n, v, src, part) { SRC.set(n, src); OUT.set(n, v); part ? PART.add(n) : PART.delete(n); if (n.data !== v) n.data = v; }
  const inner = e => { const l = [], w = document.createTreeWalker(e, 4); while (w.nextNode()) if (w.currentNode.data.trim()) l.push(w.currentNode); return l; };
  // a sentence with links or bold words inside is translated whole: "Read our <0>rules</0> first."
  function unit(e) {
    let k = '', i = 0, own = false; const kids = []; for (const n of e.childNodes) if (n.nodeType === 3) { k += n.data; if (/[A-Za-z]/.test(n.data)) { if (OUT.get(n) === n.data) return false; own = true; } } else if (n.nodeType === 1) { const t = n.matches(SKIP) ? [] : inner(n); if (t.length > 1) return false; if (t[0] && OUT.get(t[0]) === t[0].data) return false; kids.push([n, t[0]]); k += t[0] ? `<${i}>${t[0].data.trim()}</${i}>` : `<${i}/>`; i++; }
    if (!own || !kids.some(c => c[1])) return false; k = tidy(k); const r = tr(k); if (!r) { if (missing) missing.push(['unit', k, spot(e)]); return e.matches(PROSE) && words(k) > 4 ? (ask(k), true) : false; }
    const list = []; let at = 0; const say = t => { if (t) { const n = document.createTextNode(t); SRC.set(n, t); OUT.set(n, t); list.push(n); } };
    for (const m of r.t.matchAll(/<(\d+)>(.*?)<\/\1>|<(\d+)\/>/g)) { say(r.t.slice(at, m.index)); at = m.index + m[0].length; const c = kids[m[1] ?? m[3]]; if (!c) continue; if (c[1] && m[2] != null) put(c[1], m[2], c[1].data); list.push(c[0]); }
    say(r.t.slice(at)); if (kids.some(c => !list.includes(c[0]))) return false; e.replaceChildren(...list); return true;
  }
  const mixed = e => { let t = false, c = false; for (const n of e.childNodes) if (n.nodeType === 1) c = true; else if (n.nodeType === 3 && n.data.trim()) t = true; return t && c; };
  const AT = new WeakMap(); function attr(e, a) { const s = e.getAttribute(a); if (!s || !/[A-Za-z]/.test(s)) return; let o = AT.get(e); if (!o) AT.set(e, o = {}); if (o[a] === s) return; const r = tr(tidy(s)); if (!r) return missing && missing.push(['@' + a, tidy(s), spot(e)]); o[a] = r.t; if (r.t !== s) e.setAttribute(a, r.t); }
  const held = new Set(); // sentences waiting for our server as a whole
  function walk(e) {
    if (e.nodeType === 3) { const p = e.parentElement; return p && !p.closest(SKIP) && text(e); } if (e.nodeType !== 1 || e.closest(SKIP)) return;
    for (const x of [e, ...e.querySelectorAll('[aria-label],[title],[placeholder],[alt]')]) if (!x.closest(SKIP)) for (const a of ATTR) if (x.hasAttribute(a)) attr(x, a);
    for (const x of [e, ...e.querySelectorAll('*')]) if (mixed(x) && !x.closest(SKIP)) unit(x) && x.isConnected && !inner(x).some(n => OUT.get(n) === n.data) ? held.add(x) : held.delete(x);
    const w = document.createTreeWalker(e, 5, n => n.nodeType === 3 ? 1 : n.matches(SKIP) || held.has(n) ? 2 : 3), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(text);
  }
  const spot = e => { const p = []; for (let x = e; x && x !== document.body && p.length < 3; x = x.parentElement) p.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : x.classList[0] ? '.' + x.classList[0] : '')); return p.join('>'); };
  function miss(s, n) { const e = n.parentElement; if (e && e.localName === 'title' && /\/data\//.test(location.pathname)) return; if (missing) missing.push(['text', s, spot(e)]); if ((words(s) > 1 || e && e.closest('.figs')) && e && e.closest('main,dialog,title') && (!e.closest('.pick,.chip') || e.closest('#follow'))) ask(s); }

  // ---- words the page does not know: our server translates them, but only texts of our own news and pages
  let timer = 0, busy = 0; const PROSE = '.art p,.art li,.legal p,.legal li', live = /^\/api\/(?:top|feed|story|story-why|coming|five|articles|fed|brief|why|day|chart)\b(?!\?s=[A-Z,]+$)/;
  function ask(s) { if (missing || asked.has(s) || s.length > 1500) return; need.add(s); clearTimeout(timer); timer = setTimeout(send, 120); }
  async function send() {
    const l = []; let n = 0; for (const s of need) { if (l.length >= 40 || n > 9000) break; l.push(s); n += s.length; need.delete(s); asked.add(s); } if (!l.length) return; if (need.size) timer = setTimeout(send, 50);
    busy++; if (l.length > 2) root.dataset.trbusy = '';
    // the server answers with what is ready, from the top of the page down; we ask again for the rest
    let left = l; try { for (let i = 0; i < 14 && left.length; i++) { const j = await fetch(API + '/api/tr', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang, texts: left }) }).then(r => r.json()); if (!j || !j.tr) break; add(j.tr); delete root.dataset.trbusy; if (!j.more) break; left = left.filter(s => j.tr[s] == null); } } catch {}
    if (!--busy) delete root.dataset.trbusy;
  }
  function add(map) {
    let fresh = 0; for (const k in map) { const s = tidy(k); if (M.get(s) !== map[k]) { M.set(s, map[k]); cache.delete(s); fresh++; } } if (!fresh || root.dataset.tron == null) return;
    for (const n of [...PART]) { if (!n.isConnected) { PART.delete(n); continue; } const s = SRC.get(n); OUT.delete(n); n.data = s; text(n); } for (const x of [...held]) x.isConnected ? 0 : held.delete(x); walk(root);
  }
  window.TR = { lang, add, norm: s => norm(s)[0], path: p => live.test(p) ? p + (p.includes('?') ? '&' : '?') + 'lang=' + lang : p, say: s => (tr(s) || { t: s }).t, sweep: () => walk(root), orig: e => tidy(inner(e).map(n => OUT.get(n) === n.data ? SRC.get(n) ?? n.data : n.data).join('')) };

  // a page that has its own address in this language (html[data-fix]) comes with its words in place; only what the scripts add still needs us
  if (root.dataset.fix) { const w = document.createTreeWalker(root, 4); while (w.nextNode()) OUT.set(w.currentNode, w.currentNode.data); for (const e of document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')) { const o = {}; for (const a of ATTR) if (e.hasAttribute(a)) o[a] = e.getAttribute(a); AT.set(e, o); } }

  // the reader sees that it is a translation and can go back to the original: a line on top of the first three pages, a note in the footer always
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; }, hd = document.querySelector('.hd'), fm = document.querySelector('.foot .fmin');
  let seen = 0; try { seen = Number(localStorage.getItem('in_trbar')) || 0; if (seen < 3) localStorage.setItem('in_trbar', seen + 1); } catch {}
  const bar = seen < 3 && el('section', 'trbar', '<p>Translated automatically. <button type="button" data-lang-en>Show the original</button></p><button type="button" class="x" data-trbar aria-label="Hide this line"><svg class="i" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'); if (hd && bar) { bar.setAttribute('aria-label', 'Language'); hd.after(bar); }
  if (fm) fm.before(el('span', 'trnote', 'Translated automatically. If something reads differently, the English original counts.'));

  for (const p of document.querySelectorAll('[data-lpic]')) for (const e of p.children) { const a = e.srcset ? 'srcset' : 'src'; e.setAttribute(a, e.getAttribute(a).replace('/en', '/' + lang)); } // pictures of the panel exist in every language
  walk(root); root.dataset.tron = ''; open();
  new MutationObserver(l => { for (const m of l) if (m.type === 'childList') { if (!m.addedNodes.length) continue; const t = m.target; if (t.nodeType === 1 && t.isConnected && mixed(t) && !t.closest(SKIP) && unit(t) && !held.has(t) && !inner(t).some(n => OUT.get(n) === n.data)) held.add(t); for (const n of m.addedNodes) if (n.isConnected && !(t.nodeType === 1 && held.has(t))) walk(n); } else if (m.type === 'characterData') { const p = m.target.parentElement; if (p && !p.closest(SKIP)) text(m.target); } else attr(m.target, m.attributeName); }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
})();
