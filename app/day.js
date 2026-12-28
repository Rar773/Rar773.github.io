// Past days: the numbers are in the page, only the bars grow
for (const c of $$('.card')) if ($('.bars', c)) grow(c);

// the five stories of an evening stand in the page in English; readers in another language get the translated ones, as long as the bot has them (two weeks)
const fives = $('[data-five]');
if (fives && langNow !== 'en' && Date.now() - Date.parse(fives.dataset.five) < 12 * 864e5) show('/api/five?limit=14', j => { const d = (j.data || []).find(x => x.at.slice(0, 10) === fives.dataset.five); if (d) { fives.removeAttribute('translate'); fives.innerHTML = fiveList(d); } });
