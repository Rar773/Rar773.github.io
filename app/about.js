// Two numbers about us, straight from the bot
get('/api/stats').then(j => { const d = { today: j.data.last24 ?? j.data.today, week: j.data.week }; for (const e of $$('[data-stat]')) if (d[e.dataset.stat] != null) e.textContent = Number(d[e.dataset.stat]).toLocaleString('en-US'); }).catch(() => { $('#facts').hidden = true; });
