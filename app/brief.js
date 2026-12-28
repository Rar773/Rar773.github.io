// The five stories of each evening (fiveList, fiveOlder: shared.js)
show('/api/five?limit=14', j => {
  const [a, ...rest] = j.data || []; $('#today').style.minHeight = ''; if (!a) { $('#today').innerHTML = '<p class="empty">The first brief comes this evening.</p>'; return; }
  $('#today').innerHTML = `<h2 class="s">${dayName(new Date(a.at)).replace(/^(Today|Yesterday)$/, m => m + ', ' + longDay(new Date(a.at)))}</h2>${fiveList(a)}`;
  $('#older').className = 'qa'; $('#older').innerHTML = fiveOlder(rest);
}, () => { $('#today').style.minHeight = ''; if ($('#today .five')) return; /* the stories in the page itself stay */ $('#today').innerHTML = '<p class="empty">The brief is not loading. Try again in a moment.</p>'; });
