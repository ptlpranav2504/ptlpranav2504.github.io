// The page around the app: the start screen, Google's sign-in and its file picker.
// Google's key is kept in this page's memory only. It is gone when the page is closed.
(() => {
  // Public identifiers, the same Google project as the phone apps, so they open the same Sheet.
  const CLIENT_ID = '694837642169-7nm3fa63qor0nkll9kpdp23k8f1o63f9.apps.googleusercontent.com';
  const API_KEY = 'AIzaSyCt94sHiWJUxfTvZNtJgrJI4ZWxAemPBZo', PROJECT = '694837642169';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';

  const $ = s => document.querySelector(s);
  let key = null, until = 0, client = null, waiting = [], started = false;

  const valid = () => key && Date.now() < until;
  const say = t => { $('#said').textContent = t; };

  function gotKey() {
    say(''); $('#again').hidden = true;
    for (const f of waiting.splice(0)) f();
    if (started) { $('#start').hidden = true; page.onToken && page.onToken(); } else start(false);
  }

  // Straight from the tap: Safari only opens Google's window then.
  function google() {
    if (!window.google || !google_ready()) { say('Google has not loaded yet. Check your connection and try again.'); return; }
    client.requestAccessToken({ prompt: '' });
  }
  function google_ready() {
    if (client) return true;
    if (!window.google?.accounts?.oauth2) return false;
    client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE, prompt: '',
      callback: r => {
        if (r.error || !r.access_token) { say('Google did not let you in. While this is a test, only accounts on our test list can sign in.'); return; }
        if (!window.google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) { say('Google asked whether the app may keep its own files in your Drive. It needs a yes, to save your Sheet there.'); return; }
        key = r.access_token; until = Date.now() + (Number(r.expires_in || 3600) - 60) * 1000;
        gotKey();
      },
      error_callback: e => say(e.type === 'popup_failed_to_open' ? 'Your browser stopped Google’s window. Allow pop-ups for this page, then try again.' : 'Google’s window was closed before it finished. Try again.'),
    });
    return true;
  }

  function start(demo) {
    started = true; page.demo = demo;
    $('#start').hidden = true; $('#wait').hidden = false;
    window.runTheApp();
  }

  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

  const page = window.page = {
    demo: false,
    onToken: null,
    token: () => (valid() ? key : null),
    signIn: () => new Promise(ok => { waiting.push(ok); $('#start').hidden = false; $('#look').hidden = true; }),
    askAgain: () => { if ($('#start').hidden) $('#again').hidden = false; },
    signedOut: () => { key = null; until = 0; $('#again').hidden = true; },
    wrongAccount: email => { key = null; until = 0; say('This browser is in use for ' + email + '. Continue with that account, or sign out of it here first.'); },
    // Google's picker: the only way in to a household Sheet that somebody else made.
    pick: async () => {
      if (!valid()) { page.askAgain(); return []; }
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

  $('#go').addEventListener('click', google);
  $('#again button').addEventListener('click', google);
  $('#look').addEventListener('click', () => start(true));
  script('https://accounts.google.com/gsi/client').then(google_ready, () => {});

  // The keyboard covers the page on an iPhone instead of pushing it up, so the app gets the part that is left.
  const seen = window.visualViewport, fit = () => { $('#phone').style.height = seen.height + 'px'; scrollTo(0, 0); };
  if (seen && matchMedia('(max-width: 599px)').matches) { seen.addEventListener('resize', fit); seen.addEventListener('scroll', fit); fit(); }
  // Nothing to see in the app switcher
  document.addEventListener('visibilitychange', () => { $('#cover').hidden = !document.hidden; });
  addEventListener('pagehide', () => { $('#cover').hidden = false; }); addEventListener('pageshow', () => { $('#cover').hidden = true; });
})();
