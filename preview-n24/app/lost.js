// Page not found: an article built only minutes from now opens through the loader, otherwise the newest headlines
const m = location.pathname.match(/\/articles\/([a-z0-9-]{1,90})\.html$/); if (m) location.replace(BASE + '/article.html?s=' + m[1]);
$('#now').innerHTML = waitRows(5); show('/api/feed?limit=25', j => { $('#now').innerHTML = j.data.slice(0, 8).map(i => rowHtml(i, false, false, shortDay)).join(''); }, () => { $('#now').innerHTML = ''; });
