// Tells Bing and the other search engines of IndexNow about new pages of the website (Google does not take part, it reads sitemap.xml).
// The workflow "articles" runs it in the folder of the website after a push. "all" sends every address of sitemap.xml once.
// The key is no secret: it stands in public at https://instantnews24.net/<key>.txt and only shows that the message comes from the owner of the website.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const KEY = '774d9a7f6b56b4d1a07d26c4643bd77b', HOST = 'instantnews24.net';
const urls = process.argv.includes('all') ? [...readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  : (() => { const l = execSync('git diff --name-status HEAD~1 HEAD', { encoding: 'utf8' }).split('\n'), fresh = l.filter(x => /^A\t(?:articles|brief|data|ticker|(?:[a-z]{2}(?:-TW)?\/)?numbers)\/.+\.html$/.test(x)), better = l.filter(x => /^M\t(?:[a-z]{2}(?:-TW)?\/)?numbers\/.+\.html$/.test(x)); // a new result changes a few pages; a new look changes all of them, that is no news
    const daily = l.filter(x => /^M\t(?:moo-moc|crypto-options|cftc|week-ahead)\.html$/.test(x)); // pages with the numbers of the day in their title (28 Dec)
    return [...fresh, ...daily, ...(better.length <= 90 ? better : [])].map(x => `https://${HOST}/${x.slice(2).replace(/(^|\/)index\.html$/, '$1')}`); })();
if (!urls.length || !existsSync(`${KEY}.txt`)) process.exit(0);
await new Promise(r => setTimeout(r, process.argv.includes('now') ? 0 : 75_000)); // GitHub Pages needs about a minute until the new pages are there
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, 1000) }) });
console.log('IndexNow:', r.status, urls.length, 'addresses', r.ok ? '' : (await r.text()).slice(0, 200));
