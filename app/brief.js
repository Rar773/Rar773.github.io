// The five stories of each evening (fiveList, fiveOlder: shared.js)
show('/api/five?limit=14', j => {
  const [a, ...rest] = j.data || []; $('#today').style.minHeight = ''; if (!a) { $('#today').innerHTML = '<p class="empty">The first brief comes this evening.</p>'; return; }
  const d = new Date(nyDay(a.at) + 'T12:00:00'); // the day in New York, as in the list below: in Tokyo the brief comes on the next morning
  $('#today').innerHTML = `<h2 class="s">${dayName(d).replace(/^(Today|Yesterday)$/, m => m + ', ' + longDay(d))}</h2>${fiveList(a)}`;
  $('#older').className = 'qa'; $('#older').innerHTML = fiveOlder(rest); minis();
}, () => { $('#today').style.minHeight = ''; if ($('#today .five')) return; /* the stories in the page itself stay */ $('#today').innerHTML = '<p class="empty">The brief is not loading. Try again in a moment.</p>'; });
