// Notifications on this phone or computer: the switch on My list and on the page about alerts
const sw = $('#push'), st = $('#pushnote'), sp = $('#pushpicks'); let syncT = 0;
const syncSoon = () => { clearTimeout(syncT); syncT = setTimeout(syncPush, 1200); };
sp.onchange = () => { store.set('in_push_picks', sp.checked); syncSoon(); toast(sp.checked ? (Picks.get().length ? 'You will also get your picks here.' : 'Pick something above and it will reach you here.') : 'Only big news from now on.'); };
document.addEventListener('picks', () => { if (store.get('in_push_picks', false)) syncSoon(); });
async function paintPush() { const s = await pushState().catch(() => 'no'); sw.checked = s === 'on'; sw.disabled = false; sp.checked = !!store.get('in_push_picks', false); $('#pickbox').classList.toggle('open', s === 'on'); st.textContent = s === 'denied' ? 'Notifications are blocked. Allow them for this website in the browser settings.' : s === 'no' ? (isIOS ? 'On an iPhone, add InstantNews to the home screen first. Tap to see how.' : 'This browser cannot show notifications. Telegram works everywhere.') : 'Big news, at most a few times a day'; }
sw.onchange = async () => {
  const on = sw.checked; if (!pushOk()) { sw.checked = false; if (isIOS) sheet(`<h2 class="s">Alerts on an iPhone</h2><ul class="lines"><li>1. In Safari, tap Share ${''}at the bottom.</li><li>2. Tap “Add to Home Screen”.</li><li>3. Open InstantNews from the home screen and switch this on.</li></ul><p class="note">Apple allows notifications only for websites on the home screen.</p><button type="button" class="btn" data-close>Got it</button>`, 'Alerts on an iPhone'); else toast('This browser cannot show notifications.'); return; }
  sw.disabled = true; try { const s = await setPush(on); toast(s === 'on' ? 'Big news will reach you here.' : s === 'denied' ? 'Notifications are blocked in the browser settings.' : 'Notifications are off.'); } catch { toast('That did not work. Try again in a moment.'); } paintPush();
};
paintPush();
