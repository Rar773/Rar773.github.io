// Past days: the numbers are in the page, only the bars grow
for (const c of $$('.card')) if ($('.bars', c)) grow(c);

// the title of a past day ("US PCE inflation, December 23, 2026: 3.8%, expected 3.7%") is made for search engines; a reader in another language gets the heading of the page
if (langNow !== 'en' && /\/data\//.test(location.pathname)) setTimeout(() => { const h = $('main h1'), t = $('title'); if (h && t) { t.dataset.own = ''; t.textContent = h.textContent.trim() + ' | InstantNews'; } }, 900);

// the five stories of an evening stand in the page in English; readers in another language get the translated ones, as long as the bot has them (two weeks)
const fives = $('[data-five]');
if (fives && langNow !== 'en' && Date.now() - Date.parse(fives.dataset.five) < 12 * 864e5) show('/api/five?limit=14', j => { const d = (j.data || []).find(x => x.at.slice(0, 10) === fives.dataset.five); if (d) { fives.removeAttribute('translate'); fives.innerHTML = fiveList(d); if (window.mini) minis(); } });
if (fives) for (const f of ['globe', 'mini']) { const e = document.createElement('script'); e.src = document.currentScript.src.replace('/day.js', '/' + f + '.js'); e.async = false; document.head.append(e); }
