// What big funds hold: the CFTC report (twice a week since 16 December 2026), one line per market
/*cftc:start*/
// The page builder (tools/build.mjs) writes the newest report into the page with the same function, so that search engines and readers without JavaScript get it whole (28 Dec).
// weeks = the reports, cur = which one, h = the shared functions
function cftcHtml(weeks, cur, h) {
  const { esc, clear } = h, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], n = v => Math.abs(v).toLocaleString('en-US');
  const KIND = [['Stocks', ['209742', '13874A', '124603', '239742', '1170E1']], ['Interest rates and currencies', []], ['Oil, gas and metals', []], ['Crypto', []]];
  const PLAIN = [[/^Nasdaq/, 'Nasdaq 100', 0], [/^S&P/, 'S&P 500', 0], [/^Dow/, 'Dow 30', 0], [/^Russell/, 'Small US companies', 0], [/^VIX/, 'Fear index (VIX)', 0], [/T-?Note|Bond|Treasury/i, 'US 10-year bonds', 1], [/Dollar Index/i, 'US dollar', 1], [/^Euro/, 'Euro', 1], [/Yen/, 'Japanese yen', 1], [/Pound/, 'British pound', 1], [/Gold/, 'Gold', 2], [/Silver/, 'Silver', 2], [/WTI|Crude/, 'Oil', 2], [/Natural Gas/, 'Natural gas', 2], [/Bitcoin/, 'Bitcoin', 3], [/Ether/, 'Ether', 3]];
  function parts(text) { // "🟢 Heading\nwords" blocks and the last line
    const l = String(text || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).filter(x => !/^\W*CFTC Week/i.test(x)); let end = ''; const out = [];
    for (const b of l) { const t = b.replace(/^[^\p{L}\p{N}"“$]+/u, ''), m = t.match(/^Bottom line:\s*/i); if (m) { end = t.slice(m[0].length).replace(/[^\p{L}\p{N}.!?%")”]+$/u, ''); continue; } const k = t.indexOf('\n'); out.push(k > 0 ? [t.slice(0, k).trim(), t.slice(k + 1).trim()] : ['', t]); }
    return { out: out.map(x => x.map(clear)), end: end && clear(end[0].toUpperCase() + end.slice(1)) };
  }
  function row(m) {
    const p = PLAIN.find(x => x[0].test(m.name)), name = p ? p[1] : m.name.replace(/\s*\(.*\)/, ''), i = m.index52w, up = m.netChange >= 0;
    return `<div class="hold"><div class="h1"><b>${esc(name)}</b><span class="${m.net >= 0 ? 'up' : 'down'}">${m.net >= 0 ? 'Bet on a rise' : 'Bet on a fall'}</span></div>${i == null ? '' : `<div class="scale" role="img" aria-label="${i} of 100 in the last 52 weeks"><i style="left:${i}%"></i></div>`}<p class="lt2">${n(m.net)} contracts, ${m.netChange === 0 ? 'unchanged since the last report' : `${n(m.netChange)} towards a ${up ? 'rise' : 'fall'} since the last report`}.${i == null ? '' : name[0] === 'F' && /VIX/.test(name) ? (i >= 80 ? ' <b>Funds protect themselves more than in most of the year.</b>' : i <= 20 ? ' <b>Funds protect themselves less than in most of the year.</b>' : '') : i >= 80 ? ` <b>${m.net >= 0 ? 'One of the most hopeful positions of the year.' : 'This bet is smaller than in most of the year.'}</b>` : i <= 20 ? ` <b>${m.net < 0 ? 'One of the least hopeful positions of the year.' : 'This bet is smaller than in most of the year.'}</b>` : ''}</p></div>`;
  }
  const w = weeks[cur]; let d = w.data; if (typeof d === 'string') try { d = JSON.parse(d); } catch { d = {}; } const t = parts(w.claude_analysis), ms = (d && d.markets) || [], day = x => { const t = new Date(x.week_ending); return MON[t.getUTCMonth()] + ' ' + t.getUTCDate(); };
  const by = KIND.map(([k], g) => [k, ms.filter(m => { const p = PLAIN.find(x => x[0].test(m.name)); return (p ? p[2] : 2) === g; })]).filter(x => x[1].length);
  return {
    weeks: `<div class="chips" role="group" aria-label="Week">${weeks.map((x, i) => `<button type="button" class="chip" data-w="${i}" aria-pressed="${i === cur}">${i ? '' : 'Newest, '}${day(x)}</button>`).join('')}</div>`,
    say: !t.end && !t.out.length ? '' : `<h2 style="font-size:20px">In short</h2>${t.end ? `<p style="font-size:17px;color:var(--ink2);text-wrap:pretty">${esc(t.end)}</p>` : ''}${t.out.length ? `<details class="more2"><summary>The details of this report</summary>${t.out.map(([h, b]) => `<div>${h ? `<h3>${esc(h)}</h3>` : ''}<p class="note">${esc(b)}</p></div>`).join('')}</details>` : ''}`,
    mk: by.map(([k, l]) => `<h3 class="grp">${k}</h3>${l.map(row).join('')}`).join('') + `<p class="note" style="font-size:14px;margin-top:14px">Source: <a href="https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm" target="_blank" rel="noopener">CFTC, Commitments of Traders</a>.</p>`,
    ms, day: day(w)
  };
}
/*cftc:end*/
let weeks = [], cur = 0;
function draw() { const x = cftcHtml(weeks, cur, { esc, clear }), s = $('#say'); $('#weeks').innerHTML = x.weeks; s.hidden = !x.say; s.classList.remove('room'); s.innerHTML = x.say; $('#mk').innerHTML = x.mk; }
$('#weeks').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { cur = Number(b.dataset.w); draw(); } };
show('/api/cftc?limit=5', j => { weeks = j.data || []; if (weeks.length) draw(); else $('#mk').innerHTML = '<p class="empty">There is no report yet.</p>'; }, () => { if ($('#mk .hold')) return; /* the report in the page itself stays */ $('#say').hidden = true; $('#mk').innerHTML = '<p class="empty">The report is not loading. Try again in a moment.</p>'; });
