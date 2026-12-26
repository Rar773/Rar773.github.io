// Likes and comments under stories and articles. Who writes has logged in with Telegram (me.js).
const Talk = (() => {
  const { call, authed, login } = Me;
  async function mount(el, t) {
    el.innerHTML = `<div class="lh"><h2 class="s">Comments</h2><button type="button" class="chip like" aria-pressed="false">${ico('heart', 18)}<span></span></button></div><div class="tl"></div><div class="tf"></div>`;
    const lb = $('.like', el), box = $('.tl', el), form = $('.tf', el); let rows = [];
    const like = (n, on) => { lb.setAttribute('aria-pressed', on); $('span', lb).innerHTML = n ? `<span class="sr">Like this story</span> ${Number(n)}` : 'Like'; };
    like(0, false); const count = () => call('/api/social?targets=' + t).then(j => { const c = (j.data || {})[t] || {}; like(c.likes || 0, !!c.liked); }).catch(() => {}); count();
    lb.onclick = async () => { if (!authed()) return login(); lb.disabled = true; try { const j = await call('/api/likes', 'POST', { target: t }); like(j.likes, j.liked); } catch (e) { toast(e.message); } lb.disabled = false; };
    const paint = () => { box.innerHTML = rows.length ? rows.map(c => `<div class="tc" data-id="${c.id}"><span class="av" aria-hidden="true" translate="no">${esc((c.name || '?')[0].toUpperCase())}</span><div><p class="kick"><b style="color:var(--ink)" translate="no">${esc(c.name)}</b>, ${when(c.created_at)}${c.held ? ', waiting for a short check' : ''}</p><p translate="no">${esc(c.body)}</p><button type="button" class="link sm2" data-k="${c.mine ? 'del' : 'rep'}">${c.mine ? 'Delete' : 'Report'}</button></div></div>`).join('') : '<p class="note">Nobody has written yet. What do you think about it?</p>'; };
    try { rows = (await call('/api/comments?target=' + t)).data || []; } catch {} paint();
    box.onclick = async e => { const b = e.target.closest('[data-k]'); if (!b) return; const id = b.closest('.tc').dataset.id; if (b.dataset.k === 'rep') { if (!authed()) return login(); try { await call('/api/comments', 'POST', { report: id }); b.textContent = 'Reported, thank you'; b.disabled = true; } catch (x) { toast(x.message); } return; } if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really delete?'; return; } try { await call('/api/comments?id=' + id, 'DELETE'); rows = rows.filter(c => String(c.id) !== id); paint(); } catch (x) { toast(x.message); } };
    const draw = () => {
      form.onclick = null; if (!authed()) { form.innerHTML = `<button type="button" class="btn quiet" style="width:100%">${ico('tg', 20)}Log in with Telegram to write</button>`; $('button', form).onclick = login; return; }
      form.innerHTML = `<label><span class="sr">Your comment</span><textarea maxlength="1000" rows="3" placeholder="Write a comment"></textarea></label><div class="tk2"><button type="button" class="link" data-a="acc" translate="no">${esc(Me.user().name)}</button><button type="button" class="btn go" data-a="post">Post</button></div><p class="note" role="status"></p>`;
      const ta = $('textarea', form), msg = $('p', form); form.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'acc') return Me.account(); const body = ta.value.trim(); if (body.length < 2) { msg.textContent = 'Write a little more.'; return; } b.disabled = true; msg.textContent = ''; try { const j = await call('/api/comments', 'POST', { target: t, body }); rows.push(j.comment); paint(); ta.value = ''; if (j.comment.held) msg.textContent = 'Thank you. It appears after a short check.'; } catch (x) { msg.textContent = x.message; } b.disabled = false; };
    };
    draw(); Me.on(() => { draw(); count(); });
  }
  return { mount };
})();
