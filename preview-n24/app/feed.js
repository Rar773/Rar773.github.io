// The live list of headlines, on the front page and on the page with all news.
// o: path(filter) → address, onPaint(items), filter, room (how many rows at first), live(n) → true when the message is not about headlines
function feedList(o) {
  let filter = o.filter || 'all', items = [], next = null, pending = null, busy = false, room = o.room || 12;
  const first = room, rows = $('#rows'), more = $('#more'), pill = $('#pill'), path = () => o.path(filter), known = () => new Set(items.flatMap(i => [i.id, ...(i.more || []).map(m => m.id)]));
  function paint(fresh) { rows.innerHTML = items.length ? daysHtml(items.slice(0, room), fresh) : `<p class="empty">${o.none ? o.none(filter) : 'No headlines here in the last days.'}</p>`; more.hidden = !next && items.length <= room; loadQuotes(items.slice(0, room).flatMap(i => i.tickers || [])); if (o.onPaint) o.onPaint(items); }
  async function load() {
    const p = path(); next = null; room = first; pending = null; pill.classList.remove('show'); if (!mem.read(p)) { rows.innerHTML = waitRows(6); more.hidden = true; }
    await show(p, j => { if (p !== path()) return; items = j.data; next = j.next; paint(); }, () => { if (p === path()) rows.innerHTML = '<p class="empty">The headlines are not loading right now. We keep trying.</p>'; });
  }
  // a new headline: slides in at the top; for a reader further down a small button says how many came
  async function fresh() {
    const p = path(); let j; try { j = await get(p); } catch { return; } if (p !== path()) return; mem.write(p, j);
    const old = known(), add = new Set(j.data.flatMap(i => old.has(i.id) && (i.more || []).every(m => old.has(m.id)) ? [] : [i.id])); if (!add.size && items.length) return;
    const apply = () => { const last = items[items.length - 1], ids = new Set(j.data.flatMap(i => [i.id, ...(i.more || []).map(m => m.id)])), tail = items.filter(i => !ids.has(i.id) && last && i.id < j.data[j.data.length - 1].id); items = [...j.data, ...tail]; if (!tail.length) next = j.next; const was = new Map($$('.row', rows).map(r => [r.dataset.id, r.getBoundingClientRect().top])); paint(add); glide(was); pending = null; pill.classList.remove('show'); };
    const n = j.data.reduce((s, i) => s + [i.id, ...(i.more || []).map(m => m.id)].filter(x => !old.has(x)).length, 0);
    if (rows.getBoundingClientRect().top > -120 || !items.length) apply(); else { pending = apply; pill.innerHTML = ico('up', 18) + (n > 20 ? 'New headlines' : n + (n === 1 ? ' new headline' : ' new headlines')); pill.classList.add('show'); }
  }
  pill.onclick = () => { if (pending) pending(); $('#latest').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); };
  addEventListener('scroll', () => { if (pending && rows.getBoundingClientRect().top > 0) pending(); }, { passive: true });
  function pick(f, move) { filter = f; for (const x of $$('#filters .chip')) { const on = x.dataset.f === f; x.setAttribute('aria-pressed', on); if (on && move) x.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); } }
  $('#filters').onclick = e => { const b = e.target.closest('.chip'); if (!b || b.dataset.f === filter) return; pick(b.dataset.f, true); if (o.onFilter) o.onFilter(filter); load(); };
  more.onclick = async () => { if (busy) return; const from = Math.min(room, items.length); room += 20; if (items.length >= room || !next) { paint(); return reveal(from); } busy = true; more.disabled = true; more.textContent = 'Loading'; try { const p = path(), j = await get(p + '&before=' + next), have = known(); if (p === path()) { items = items.concat(j.data.filter(i => !have.has(i.id))); next = j.next; paint(); reveal(from); } } catch { toast('Could not load more. Try again.'); } more.disabled = false; more.textContent = 'Show more headlines'; busy = false; };
  // the older rows make room for a new one instead of jumping down
  function glide(was) { if (calm.matches) return; for (const r of $$('.row', rows)) { const y = was.get(r.dataset.id); if (y === undefined) continue; const d = y - r.getBoundingClientRect().top; if (d && Math.abs(d) < 700) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
  // the added rows follow each other in quickly, the reader's place in the list stays
  function reveal(from) { if (calm.matches) return; $$('.row', rows).slice(from).forEach((r, k) => r.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(k, 8) * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); }
  Live.state(up => { const l = $('#live'); l.classList.toggle('on', up); $('span', l).textContent = up ? 'Live' : 'Updating'; });
  Live.on(n => { if (n && n.type === 'imbalance') return o.onOrders && o.onOrders(); if (!o.still || !o.still()) fresh(); });
  every(() => { if (!o.still || !o.still()) fresh(); }, 45e3);
  pick(filter, false);
  return { load, fresh, pick, items: () => items };
}
