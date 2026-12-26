// The button of the reader's own browser stands out. On a phone and in Safari the panel does not work: we say so, before anybody goes to a store.
(() => {
  const u = navigator.userAgent, box = $('#stores'), l = $$('[data-store]', box), phone = matchMedia('(max-width:699px)').matches && matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/.test(u);
  const mine = phone || /Safari\//.test(u) && !/Chrom|Edg|Firefox/.test(u) ? '' : /Firefox\//.test(u) ? 'firefox' : /Edg\//.test(u) ? 'edge' : 'chrome', b = l.find(x => x.dataset.store === mine);
  for (const x of l) if (x !== b) { x.classList.remove('go'); x.classList.add('quiet'); }
  if (b) box.prepend(b); else $('#need').hidden = false;
})();
