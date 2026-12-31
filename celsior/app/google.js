// The page around the app: the start screen, Google's sign-in and its file picker.
// Google's key is kept in this page's memory only. It is gone when the page is closed.
(() => {
  // Public identifiers, the same Google project as the phone apps, so they open the same Sheet.
  const CLIENT_ID = '694837642169-7nm3fa63qor0nkll9kpdp23k8f1o63f9.apps.googleusercontent.com';
  const API_KEY = 'AIzaSyCt94sHiWJUxfTvZNtJgrJI4ZWxAemPBZo', PROJECT = '694837642169';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';

  const $ = s => document.querySelector(s);
  let key = null, until = 0, client = null, waiting = [], started = false, account = '';

  // Opened from the Home Screen it is an app of its own: no browser bars, and its own storage.
  const home = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const iphone = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const HERE = location.origin + location.pathname.replace(/index\.html$/, ''), IN = HERE + ' in', STATE = HERE + ' state', WAY = HERE + ' way';
  document.body.className = home ? 'home' : iphone ? 'iphone' : 'tab';

  const NO = 'Google did not let you in. While this is a test, only accounts on our test list can sign in.';
  const ASK = 'Google asked whether the app may keep its own files in your Drive. It needs a yes, to save your Sheet there.';
  const valid = () => key && Date.now() < until;
  const BAR = $('#again span').textContent;
  // On the start screen, or in the bar once the app is open
  const say = t => { if (started && $('#start').hidden) { $('#again span').textContent = t || BAR; $('#again').hidden = !t; } else $('#said').textContent = t; };

  function gotKey() {
    say(''); $('#again').hidden = true; $('#again span').textContent = BAR; localStorage.setItem(IN, '1');
    for (const f of waiting.splice(0)) f();
    if (started) { $('#start').hidden = true; page.onToken && page.onToken(); } else start(false);
  }

  // Straight from the tap: Safari only opens Google's window then.
  function google() {
    if (home && localStorage.getItem(WAY)) return leave(); // the pop-up did not work on this phone before
    if (!google_ready()) { load(); say(navigator.onLine === false ? 'You are offline. What you add is kept until you are back.' : 'Google was not ready yet. Try again.'); return; }
    setTimeout(() => { if (home && !valid()) $('#other').hidden = false; }, 15000);
    client.requestAccessToken({ prompt: '', login_hint: account });
  }
  // The other way, if Google's window can't answer a Home Screen app: go to Google's page and come back.
  // Needs this address among the client's "Authorized redirect URIs" in Google Cloud.
  function leave() {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(STATE, state);
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: HERE, response_type: 'token', scope: SCOPE, state, ...(account && { login_hint: account }) }));
  }
  function back() {
    const r = new URLSearchParams(location.hash.slice(1)), mine = localStorage.getItem(STATE);
    if (!r.has('state')) return;
    history.replaceState(null, '', HERE); localStorage.removeItem(STATE);
    if (r.get('state') !== mine) return;
    if (!r.get('access_token')) return NO;
    if (!(r.get('scope') || '').split(' ').includes(SCOPE)) return ASK;
    localStorage.setItem(WAY, 'page'); key = r.get('access_token'); until = Date.now() + (Number(r.get('expires_in') || 3600) - 60) * 1000;
  }
  function google_ready() {
    if (client) return true;
    if (!window.google?.accounts?.oauth2) return false;
    client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE, prompt: '',
      callback: r => {
        if (r.error || !r.access_token) { say(NO); return; }
        if (!window.google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) { say(ASK); return; }
        key = r.access_token; until = Date.now() + (Number(r.expires_in || 3600) - 60) * 1000;
        gotKey();
      },
      error_callback: e => { if (home) $('#other').hidden = false; say(e.type === 'popup_failed_to_open' ? 'Your browser stopped Google’s window. Allow pop-ups for this page, then try again.' : 'Google’s window was closed before it finished. Try again.'); },
    });
    return true;
  }

  function start(demo) {
    started = true; page.demo = demo;
    $('#start').hidden = true; $('#wait').hidden = false;
    // On a quick start this page is ready before Flutter's part is; that one then starts by itself.
    if (window.runTheApp) window.runTheApp(); else page.runWhenReady = true;
  }

  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

  const page = window.page = {
    demo: false,
    onToken: null,
    token: () => (valid() ? key : null),
    signIn: () => new Promise(ok => { waiting.push(ok); $('#start').hidden = false; $('#look').hidden = true; }),
    askAgain: email => { account = email || ''; if ($('#start').hidden) $('#again').hidden = false; },
    signedOut: () => { key = null; until = 0; account = ''; $('#again').hidden = true; localStorage.removeItem(IN); },
    homeBar: home ? $('#bar').offsetHeight : 0,
    wrongAccount: email => { key = null; until = 0; account = email; say('Set up for ' + email + '. Use that account.'); },
    // Google's picker: the only way in to a household Sheet that somebody else made.
    pick: async () => {
      if (!valid()) { page.askAgain(account); return []; }
      if (!window.gapi) await script('https://apis.google.com/js/api.js');
      await new Promise(ok => window.gapi.load('picker', ok));
      return new Promise(ok => {
        const g = window.google.picker, view = new g.View(g.ViewId.DOCS);
        view.setMimeTypes('application/vnd.google-apps.spreadsheet');
        new g.PickerBuilder().setDeveloperKey(API_KEY).setAppId(PROJECT).setOAuthToken(key).addView(view)
          .setCallback(d => { if (d.action === g.Action.PICKED) ok(d.docs.map(x => x.id)); else if (d.action === g.Action.CANCEL) ok([]); })
          .build().setVisible(true);
      });
    },
  };

  $('#again button').addEventListener('click', google);
  $('#look').addEventListener('click', () => start(true));
  for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', google);

  // Back from Google, or signed in before: straight into the app, with what is kept here until Google is needed.
  const trouble = back();
  addEventListener('DOMContentLoaded', () => {
    if (valid()) gotKey(); else if (localStorage.getItem(IN)) { start(false); if (trouble) say(trouble); } else if (trouble) say(trouble);
  });
  const load = () => script('https://accounts.google.com/gsi/client').then(google_ready, () => {});
  load();
  $('#other').addEventListener('click', leave);
  // Opens without internet too
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  // The keyboard covers the page on an iPhone instead of pushing it up, so the app gets the part that is left.
  const seen = window.visualViewport, fit = () => { $('#phone').style.height = seen.height + 'px'; scrollTo(0, 0); };
  if (seen && matchMedia('(max-width: 599px)').matches) { seen.addEventListener('resize', fit); seen.addEventListener('scroll', fit); fit(); }
  // Nothing to see in the app switcher
  document.addEventListener('visibilitychange', () => { $('#cover').hidden = !document.hidden; });
  addEventListener('pagehide', () => { $('#cover').hidden = false; }); addEventListener('pageshow', () => { $('#cover').hidden = true; });
})();
