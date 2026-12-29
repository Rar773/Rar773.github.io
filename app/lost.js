// Page not found: an article built only minutes from now opens through the loader, otherwise the newest headlines
// links copied by AI assistants sometimes lose the "#" before a marked text (…/2026-12-17.html:~:text=…)
const cut = location.pathname.match(/^(\/.*?\.html)(?:%23|#)?:~:(text=.*)$/i); if (cut) location.replace(cut[1] + '#:~:' + cut[2]);
// the new look was tried out in a hidden folder first
if (!BASE && location.pathname.startsWith('/preview-n24/')) location.replace(location.pathname.slice(12) + location.search + location.hash);
// /ticker/nvda.html is written NVDA.html; a stock without a page of its own opens as a list of its news
const tk = location.pathname.match(/\/ticker\/([a-z.]{1,6}?)(?:\.html)?\/?$/i); if (tk) location.replace(BASE + (tk[1] === tk[1].toUpperCase() ? '/list.html?t=' + tk[1] : '/ticker/' + tk[1].toUpperCase() + '.html'));
const m = location.pathname.match(/\/articles\/([a-z0-9-]{1,90})\.html$/); if (m) location.replace(BASE + '/article.html?s=' + m[1]);
$('#now').innerHTML = waitRows(5); show('/api/feed?limit=25', j => { $('#now').innerHTML = j.data.slice(0, 8).map(i => rowHtml(i, false, false, shortDay)).join(''); }, () => { $('#now').innerHTML = ''; });
