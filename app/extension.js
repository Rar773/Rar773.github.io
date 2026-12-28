// The button of the reader's own browser stands out. On a phone and in Safari the panel does not work: we say so, before anybody goes to a store.
(() => {
  const u = navigator.userAgent, box = $('#stores'), again = $('#again'), l = $$('[data-store]', box), phone = matchMedia('(max-width:699px)').matches && matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/.test(u);
  const mine = phone || /Safari\//.test(u) && !/Chrom|Edg|Firefox/.test(u) ? '' : /Firefox\//.test(u) ? 'firefox' : /Edg\//.test(u) ? 'edge' : 'chrome', b = l.find(x => x.dataset.store === mine);
  for (const x of l) if (x !== b) { x.classList.remove('go'); x.classList.add('quiet'); }
  if (b) box.prepend(b); else $('#need').hidden = false;
  // the same button once more below the list of what it does, only the one of the reader's own browser
  const l2 = $$('[data-store]', again), b2 = l2.find(x => x.dataset.store === mine); if (b2) l2.forEach(x => x === b2 || x.remove()); else again.remove();
  // The stores count their own installs by the mark in the link: "x-ad" when the reader came from an ad of ours, otherwise "website". The page counts how often the buttons are pressed, as a sum per day. Nothing about the reader
  const s = (new URLSearchParams(location.search).get('utm_source') || '').replace(/[^a-z0-9.-]/gi, '').slice(0, 40);
  for (const x of [...l, ...(b2 ? [b2] : [])]) if (x.dataset.store !== 'edge') x.href = x.href.split('?')[0] + '?utm_source=' + (s || 'website');
  if (COUNT && location.hostname === 'instantnews24.net' && !navigator.webdriver) for (const at of [box, again]) at.addEventListener('click', e => { const a = e.target.closest('[data-store]'); if (a) try { navigator.sendBeacon(API + '/api/press?w=' + a.dataset.store + (s ? '&r=' + encodeURIComponent(s + '.utm') : '')); } catch {} });
})();
