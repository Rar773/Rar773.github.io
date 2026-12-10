// InstantNews — likes and comments. Log in with Telegram: no password, we only keep the Telegram name.
// The session key stays in this browser (localStorage) only because the reader logged in; there are no cookies.
const Social = (() => {
  const KEY = 'in_session';
  let session = null;
  try { session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  const subs = new Set();
  const authed = () => !!(session && session.token);
  const me = () => (session && session.user) || null;

  async function call(path, opts = {}) {
    const headers = {};
    if (opts.body) headers['content-type'] = 'application/json';
    if (authed()) headers.authorization = 'Bearer ' + session.token;
    const r = await fetch(API + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && authed()) setSession(null);
    if (!r.ok || j.success === false) { const e = new Error(j.error === 'login' ? 'Please log in first.' : j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; }
    return j;
  }
  function setSession(s) {
    session = s;
    try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch {}
    subs.forEach(f => { try { f(); } catch {} });
  }

  // ---- log in dialog
  let dlg, pollTimer, pending;
  function ensureDialog() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'soc-dlg';
    dlg.innerHTML = '<button type="button" class="soc-x" aria-label="Close">×</button>' +
      '<h2>Join the conversation</h2>' +
      '<p>Log in with Telegram to like and comment. No password, no e-mail — we only keep your Telegram name.</p>' +
      '<a class="soc-tg" target="_blank" rel="noopener" href="#">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z"/></svg>Log in with Telegram</a>' +
      '<p class="soc-step"></p>' +
      '<p class="soc-fine">By logging in you agree to our <a href="/terms.html#comments">comment rules</a> and <a href="/privacy.html#accounts">privacy policy</a>.</p>';
    document.body.appendChild(dlg);
    dlg.querySelector('.soc-x').onclick = () => dlg.close();
    dlg.addEventListener('close', () => { clearTimeout(pollTimer); pending = null; });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.querySelector('.soc-tg').addEventListener('click', e => {
      if (!pending) { e.preventDefault(); return; }
      step('Tap <b>Start</b> in our Telegram bot, then <b>✅ Log in to InstantNews</b>. This window updates by itself.');
      poll();
    });
    return dlg;
  }
  const step = h => { dlg.querySelector('.soc-step').innerHTML = h; };
  async function login() {
    ensureDialog();
    const a = dlg.querySelector('.soc-tg');
    a.classList.add('wait'); a.href = '#'; step('');
    if (!dlg.open) dlg.showModal();
    try {
      const j = await call('/api/auth/start', { method: 'POST', body: {} });
      pending = j.nonce; a.href = j.url; a.classList.remove('wait');
    } catch (e) { step(esc(e.message)); }
  }
  async function poll() {
    clearTimeout(pollTimer);
    if (!pending) return;
    try {
      const j = await call('/api/auth/poll?nonce=' + pending);
      if (j.token) { setSession({ token: j.token, user: j.user }); step('✅ Logged in as <b>' + esc(j.user.name) + '</b>.'); setTimeout(() => dlg.open && dlg.close(), 900); return; }
    } catch (e) { if (e.status === 410) { step('This login link expired. <a href="#" class="soc-again">Get a new one</a>'); dlg.querySelector('.soc-again').onclick = ev => { ev.preventDefault(); login(); }; return; } }
    pollTimer = setTimeout(poll, 2000);
  }

  // ---- counts for many items at once
  async function counts(targets) {
    if (!targets.length) return {};
    try { return (await call('/api/social?targets=' + targets.join(','))).data || {}; } catch { return {}; }
  }
  const heart = on => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.3C.5 8.7 2.3 5 6 5c2.1 0 3.4 1.2 4 2.3h4C14.6 6.2 15.9 5 18 5c3.7 0 5.5 3.7 4 6.7C19.5 16.4 12 21 12 21z"' + (on ? '' : ' fill="none" stroke="currentColor" stroke-width="2"') + '/></svg>';
  const bubble = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

  function barHTML(t, c, withComments) {
    c = c || { likes: 0, comments: 0, liked: false };
    return '<button type="button" class="soc-like' + (c.liked ? ' on' : '') + '" data-soc-like="' + t + '" aria-pressed="' + c.liked + '" aria-label="Like">' + heart(c.liked) + '<span>' + (c.likes || '') + '</span></button>' +
      (withComments ? '<button type="button" class="soc-cm" data-soc-open="' + t + '" aria-label="Comments">' + bubble + '<span>' + (c.comments || '') + '</span></button>' : '');
  }

  // ---- a thread (comments + form) inside el
  async function thread(el, t) {
    el.classList.add('soc-thread');
    el.innerHTML = '<div class="soc-list"><p class="soc-empty">Loading comments…</p></div><div class="soc-form"></div>';
    const list = el.querySelector('.soc-list');
    let rows = [];
    try { rows = (await call('/api/comments?target=' + t)).data || []; } catch {}
    const item = c => '<div class="soc-c" data-id="' + c.id + '"><div class="soc-av" aria-hidden="true">' + esc((c.name || '?')[0].toUpperCase()) + '</div><div class="soc-cb">' +
      '<div class="soc-ch"><b>' + esc(c.name) + '</b><time datetime="' + esc(c.created_at) + '">' + esc(timeAgo(c.created_at)) + '</time>' + (c.held ? '<span class="soc-held">waiting for review</span>' : '') + '</div>' +
      '<p>' + esc(c.body) + '</p>' +
      '<div class="soc-ca">' + (c.mine ? '<button type="button" data-soc-del="' + c.id + '">Delete</button>' : '<button type="button" data-soc-rep="' + c.id + '">Report</button>') + '</div></div></div>';
    const paint = () => { list.innerHTML = rows.length ? rows.map(item).join('') : '<p class="soc-empty">No comments yet — be the first.</p>'; };
    paint();
    const form = el.querySelector('.soc-form');
    const drawForm = () => {
      if (!authed()) { form.innerHTML = '<button type="button" class="soc-login">Log in with Telegram to comment</button>'; form.querySelector('.soc-login').onclick = login; return; }
      form.innerHTML = '<textarea maxlength="1000" rows="3" placeholder="Add a comment…" aria-label="Your comment"></textarea>' +
        '<div class="soc-fr"><span class="soc-who">as <b>' + esc(me().name) + '</b> · <button type="button" class="soc-acc">account</button></span><span class="soc-msg" role="status"></span><button type="button" class="soc-post">Post</button></div>';
      const ta = form.querySelector('textarea'), msg = form.querySelector('.soc-msg'), btn = form.querySelector('.soc-post');
      form.querySelector('.soc-acc').onclick = () => account(form, drawForm);
      btn.onclick = async () => {
        const body = ta.value.trim();
        if (body.length < 2) { msg.textContent = 'Write a little more.'; return; }
        btn.disabled = true; msg.textContent = '';
        try {
          const j = await call('/api/comments', { method: 'POST', body: { target: t, body } });
          rows.push(j.comment); paint(); ta.value = '';
          msg.textContent = j.comment.held ? 'Thanks — your comment will appear after a quick review.' : '';
          const cnt = document.querySelectorAll('[data-soc-open="' + t + '"] span');
          if (!j.comment.held) cnt.forEach(s => { s.textContent = (parseInt(s.textContent) || 0) + 1; });
        } catch (e) { msg.textContent = e.message; }
        btn.disabled = false;
      };
    };
    drawForm();
    subs.add(drawForm);
    list.addEventListener('click', async e => {
      const d = e.target.closest('[data-soc-del]'), r = e.target.closest('[data-soc-rep]');
      if (d) {
        if (d.dataset.sure !== '1') { d.dataset.sure = '1'; d.textContent = 'Really delete?'; return; }
        try { await call('/api/comments?id=' + d.dataset.socDel, { method: 'DELETE' }); rows = rows.filter(c => String(c.id) !== d.dataset.socDel); paint(); } catch (er) { d.textContent = er.message; }
      }
      if (r) {
        if (!authed()) return login();
        try { await call('/api/comments', { method: 'POST', body: { report: r.dataset.socRep } }); r.textContent = 'Reported — thanks'; r.disabled = true; } catch (er) { r.textContent = er.message; }
      }
    });
  }

  // ---- account: change name, log out, delete account
  function account(form, back) {
    form.innerHTML = '<div class="soc-acct"><label>Your name <input maxlength="30" value="' + esc(me().name) + '"></label>' +
      '<div class="soc-fr"><button type="button" class="soc-save">Save name</button><button type="button" class="soc-out">Log out</button><button type="button" class="soc-delacc">Delete account</button><button type="button" class="soc-back">Back</button></div><span class="soc-msg" role="status"></span></div>';
    const msg = form.querySelector('.soc-msg');
    form.querySelector('.soc-back').onclick = back;
    form.querySelector('.soc-save').onclick = async () => {
      try { const j = await call('/api/me', { method: 'POST', body: { name: form.querySelector('input').value } }); setSession({ token: session.token, user: { ...me(), name: j.user.name } }); } catch (e) { msg.textContent = e.message; }
    };
    form.querySelector('.soc-out').onclick = async () => { try { await call('/api/logout', { method: 'POST', body: {} }); } catch {} setSession(null); };
    const del = form.querySelector('.soc-delacc');
    del.onclick = async () => {
      if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Delete account and all my comments?'; return; }
      try { await call('/api/me', { method: 'DELETE' }); setSession(null); } catch (e) { msg.textContent = e.message; }
    };
  }

  // ---- like buttons and comment toggles anywhere on the page
  document.addEventListener('click', async e => {
    const lb = e.target.closest('[data-soc-like]');
    if (lb) {
      e.preventDefault(); e.stopPropagation();
      if (!authed()) return login();
      lb.disabled = true;
      try {
        const j = await call('/api/likes', { method: 'POST', body: { target: lb.dataset.socLike } });
        document.querySelectorAll('[data-soc-like="' + lb.dataset.socLike + '"]').forEach(b => { b.classList.toggle('on', j.liked); b.setAttribute('aria-pressed', j.liked); b.innerHTML = heart(j.liked) + '<span>' + (j.likes || '') + '</span>'; });
      } catch {}
      lb.disabled = false;
      return;
    }
    const ob = e.target.closest('[data-soc-open]');
    if (ob) {
      e.preventDefault(); e.stopPropagation();
      const host = ob.closest('[data-soc-host]');
      let box = host && host.querySelector(':scope > .soc-box');
      if (box) { box.remove(); return; }
      if (!host) return;
      box = document.createElement('div'); box.className = 'soc-box';
      host.appendChild(box);
      thread(box, ob.dataset.socOpen);
    }
  });

  // like/comment bars for every [data-soc-target] inside root (one request for all)
  async function hydrate(root) {
    const els = [...(root || document).querySelectorAll('[data-soc-target]:not([data-soc-done])')];
    if (!els.length) return;
    els.forEach(el => { el.dataset.socDone = '1'; el.innerHTML = barHTML(el.dataset.socTarget, null, el.dataset.socComments !== '0'); });
    const data = await counts([...new Set(els.map(el => el.dataset.socTarget))]);
    els.forEach(el => { el.innerHTML = barHTML(el.dataset.socTarget, data[el.dataset.socTarget], el.dataset.socComments !== '0'); });
  }
  // a whole block (article page): bar + open thread
  async function mount(el, t) {
    el.innerHTML = '<h2>Comments</h2><div class="soc-bar" data-soc-target="' + t + '" data-soc-comments="0"></div><div class="soc-box"></div>';
    hydrate(el);
    thread(el.querySelector('.soc-box'), t);
  }
  subs.add(() => { document.querySelectorAll('[data-soc-done]').forEach(el => el.removeAttribute('data-soc-done')); hydrate(document); });
  return { login, hydrate, mount, authed, me };
})();
