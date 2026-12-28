// The five stories of each evening
const five = d => `<ol class="five">${d.items.map(i => `<li><div><h3>${i.id ? `<a href="${storyUrl(i.id)}">${esc(i.title)}</a>` : esc(i.title)}</h3>${i.note ? `<p class="note" style="font-size:15px;color:var(--ink3)">${esc(i.note)}</p>` : ''}<p class="note" style="font-size:16px">${esc(i.text)}</p></div></li>`).join('')}</ol>`;
show('/api/five?limit=14', j => {
  const [a, ...rest] = j.data || []; $('#today').style.minHeight = ''; if (!a) { $('#today').innerHTML = '<p class="empty">The first brief comes this evening.</p>'; return; }
  $('#today').innerHTML = `<h2 class="s">${dayName(new Date(a.at)).replace(/^(Today|Yesterday)$/, m => m + ', ' + longDay(new Date(a.at)))}</h2>${five(a)}`;
  $('#older').className = 'qa'; $('#older').innerHTML = rest.length ? `<h2 class="s">Earlier days</h2><div>${rest.map(d => `<details><summary>${longDay(new Date(d.at))}</summary>${five(d)}</details>`).join('')}</div>` : '';
}, () => { $('#today').style.minHeight = ''; $('#today').innerHTML = '<p class="empty">The brief is not loading. Try again in a moment.</p>'; });
