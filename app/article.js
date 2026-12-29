// One article. A built page brings its text along; article.html?s=<name> loads one that is only minutes old.
const M = $('#main'), pre = $('#article-data');
const whole = a => { document.title = quo(a.title) + ' | InstantNews'; M.innerHTML = articleHtml(a); };
function live(a) {
  M.removeAttribute('aria-busy'); const t = $('.kick time'); if (t) { const d = new Date(a.created_at); t.textContent = `${longDay(d)}, ${hm(d)}`; }
  const f = $('#follow'); if (f) f.innerHTML = followHtml((f.dataset.t || '').split(/[,\s]+/).filter(Boolean).map(x => '$' + x.replace(/^\$/, '')));
  const link = SITE + '/articles/' + a.slug + '.html'; $('#copy').onclick = async () => toast(await copy(link) ? 'Link copied.' : 'Could not copy the link.');
  $('#send').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: a.title, url: link }); } catch {} return; } sheet(`<h2 class="s">Share this story</h2><a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(a.title)}&url=${encodeURIComponent(link)}">On X</a><a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(a.title)}">On Telegram</a><button type="button" class="link" data-close>Close</button>`, 'Share'); };
  // a tap on a small number opens the list of sources
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('sup a') && $('#sources')) $('#sources').open = true; });
  seen($('.acts'), () => Talk.mount($('#talk'), 'a:' + a.id));
  get('/api/articles?limit=5').then(j => { const l = j.data.filter(x => x.slug !== a.slug).slice(0, 3); if (l.length) $('#next').innerHTML = `<h2 class="s">More stories</h2><div class="pics" style="margin-top:8px">${l.map(x => picHtml(x)).join('')}</div>`; }).catch(() => {});
}
const gone = () => { M.removeAttribute('aria-busy'); M.innerHTML = `<h1>This article is not here any more</h1><p class="lede">It may have been removed. The newest ones are one tap away.</p><a class="btn go" href="${BASE}/articles.html">All articles</a>`; };
if (pre) live(JSON.parse(pre.textContent)); else (async () => { const s = new URLSearchParams(location.search).get('s') || ''; if (!/^[a-z0-9-]{1,90}$/.test(s)) return gone(); let a = null; try { a = (await get('/api/articles?s=' + encodeURIComponent(s))).data[0]; } catch {} if (!a) return gone(); whole(a); live(a); })();
