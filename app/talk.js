// Likes and comments under stories and articles. Log in with Telegram: no password, we keep only the Telegram name.
// The key stays in this browser until the reader logs out; there are no cookies.
const Talk = (() => {
  let ses = store.get('in_session', null); const subs = new Set(), authed = () => !!(ses && ses.token), me = () => (ses && ses.user) || { name: '' };
  const keep = s => { ses = s; s ? store.set('in_session', s) : store.del('in_session'); subs.forEach(f => f()); };
  async function call(path, method = 'GET', body) {
    const headers = {}; if (body) headers['content-type'] = 'application/json'; if (authed()) headers.authorization = 'Bearer ' + ses.token;
    const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), j = await r.json().catch(() => ({})); if (r.status === 401 && authed()) keep(null);
    if (!r.ok || j.success === false) { const e = new Error(j.error === 'login' ? 'Log in first.' : j.error || 'That did not work. Try again in a moment.'); e.status = r.status; throw e; } return j;
  }
  // ---- log in: the button opens our Telegram bot, the page waits until the reader has confirmed there
  function login() {
    let nonce = '', t = 0; const d = sheet(`<h2 class="s">Join in with Telegram</h2><p class="note">No password and no e-mail. We keep only your Telegram name.</p><a class="btn go" id="lg" target="_blank" rel="noopener" aria-disabled="true">${ico('tg', 20)}Log in with Telegram</a><p class="note" id="ls" role="status"></p><p class="note" style="font-size:14px">By logging in you accept our <a href="${BASE}/terms.html#comments">rules for comments</a> and our <a href="${BASE}/privacy.html#accounts">privacy policy</a>.</p><button type="button" class="link" data-close>Close</button>`, 'Log in'), a = $('#lg', d), say = h => { const s = $('#ls', d); if (s) s.innerHTML = h; };
    d.addEventListener('close', () => { clearTimeout(t); nonce = ''; });
    const start = () => call('/api/auth/start', 'POST', {}).then(j => { nonce = j.nonce; a.href = j.url; a.removeAttribute('aria-disabled'); }).catch(e => say(esc(e.message))); start();
    const poll = async () => { clearTimeout(t); if (!nonce) return; try { const j = await call('/api/auth/poll?nonce=' + nonce); if (j.token) { keep({ token: j.token, user: j.user }); d.close(); toast('Hello, ' + j.user.name + '.'); return; } } catch (e) { if (e.status === 410) { say('This link is too old. Tap the button again.'); nonce = ''; start(); return; } } t = setTimeout(poll, 2000); };
    a.onclick = e => { if (!nonce) { e.preventDefault(); return; } say('Press Start in Telegram and then Log in. This window closes by itself.'); poll(); };
  }
  function account(box, back) {
    box.innerHTML = `<label class="field"><span class="sr">Your name</span><input maxlength="30" value="${esc(me().name)}"><button type="button" data-a="save">Save</button></label><div class="tk2"><button type="button" class="link" data-a="out">Log out</button><button type="button" class="link" data-a="del">Delete my account</button><button type="button" class="link" data-a="back">Back</button></div><p class="note" role="status"></p>`;
    const msg = $('p', box); box.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a; try {
      if (k === 'back') back(); if (k === 'save') { const j = await call('/api/me', 'POST', { name: $('input', box).value }); keep({ token: ses.token, user: { ...me(), name: j.user.name } }); toast('Your name is saved.'); }
      if (k === 'out') { await call('/api/logout', 'POST', {}).catch(() => {}); keep(null); } if (k === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete the account and all my comments?'; return; } await call('/api/me', 'DELETE'); keep(null); toast('Your account is deleted.'); }
    } catch (x) { msg.textContent = x.message; } };
  }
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
      form.innerHTML = `<label><span class="sr">Your comment</span><textarea maxlength="1000" rows="3" placeholder="Write a comment"></textarea></label><div class="tk2"><button type="button" class="link" data-a="acc" translate="no">${esc(me().name)}</button><button type="button" class="btn go" data-a="post">Post</button></div><p class="note" role="status"></p>`;
      const ta = $('textarea', form), msg = $('p', form); form.onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'acc') return account(form, draw); const body = ta.value.trim(); if (body.length < 2) { msg.textContent = 'Write a little more.'; return; } b.disabled = true; msg.textContent = ''; try { const j = await call('/api/comments', 'POST', { target: t, body }); rows.push(j.comment); paint(); ta.value = ''; if (j.comment.held) msg.textContent = 'Thank you. It appears after a short check.'; } catch (x) { msg.textContent = x.message; } b.disabled = false; };
    };
    draw(); subs.add(() => { draw(); count(); });
  }
  return { mount };
})();
