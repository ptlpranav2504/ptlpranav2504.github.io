// Where the buttons go. On launch day, put the two store pages here.
const GET = { android: 'celsior-47.apk', iphone: 'app/' };

{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = (n, cents = 2) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: cents, maximumFractionDigits: cents });
  const small = n => { const [a, b] = money(n).split('.'); return `${a}<small>.${b}</small>`; };

  // ---- The button: the Android app, or on an iPhone the test version that runs in the browser.
  const iphone = /iPhone|iPad/.test(navigator.userAgent);
  for (const a of $$('[data-get]')) {
    a.href = iphone ? GET.iphone : GET.android;
    if (iphone) a.textContent = a.closest('.top') ? 'Try it' : 'Try it in your browser';
  }
  if (iphone) $('.side small').textContent = 'Free test version. Nothing to install.';
  // A link to a question opens it
  const open = () => { const q = location.hash && $(location.hash); if (q && q.matches('details')) { q.open = true; q.scrollIntoView({ block: 'center' }); } };
  addEventListener('hashchange', open); addEventListener('load', open);
  for (const a of $$('a[href="#install"]')) a.addEventListener('click', () => setTimeout(open));

  gsap.registerPlugin(ScrollTrigger, SplitText);
  makeRange($('#range')); makeRange($('#range2'), { peak: .42, horizon: .56, small: [.38, .6] });
  let was = 0;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 6) return; $('.top').classList.toggle('away', y > was && y > 90); $('.top').classList.toggle('over', y > 90); was = y; }, { passive: true });

  // ---- The headline widens as the range rises under it
  document.fonts.ready.then(() => {
    if (!still) {
      const words = new SplitText('.hero h1', { type: 'words' }).words;
      gsap.from(words, { yPercent: 40, opacity: 0, fontVariationSettings: '"wdth" 75, "wght" 200', duration: 1.5, ease: 'expo.out', stagger: .06 });
      gsap.to('#range', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    ScrollTrigger.refresh();
  });

  // ---- A month: it fills in once by itself, then the days are yours to run along
  const bought = { 1: 72.15, 6: 98.75, 9: 64.9, 12: 142, 15: 112.3, 17: 18.5, 19: 84, 22: 110.5, 23: 129.95, 24: 61.4, 27: 74.2, 29: 38 }, LIMIT = 2000, TODAY = 23;
  const total = d => Object.entries(bought).reduce((n, [k, v]) => n + (+k <= d ? v : 0), 0), bills = d => (d < 12 ? 142 : 0) + (d < 24 ? 22.99 : 0) + (d < 25 ? 45 : 0) + (d < 27 ? 520 : 0);
  $('#cBars').innerHTML = Array.from({ length: 31 }, () => '<i></i>').join('');
  const bars = $$('#cBars i'), along = $('#cDayIs'), shown = { n: 0 };
  let day = 0;
  const setDay = (d, quick) => {
    if (d === day) return;
    day = d;
    const top = total(31) * 1.02, spent = total(d), due = bills(d), safe = LIMIT - spent - due, left = 32 - d;
    bars.forEach((b, i) => { const on = i < d; b.style.height = (on ? Math.max(5, total(i + 1) / top * 100) : 3) + '%'; b.className = i === d - 1 ? 'today' : on ? 'on' : ''; });
    $('#cLeft').textContent = d === 31 ? 'Last day' : `${left} days left`; $('#cBills').textContent = money(due); $('#cSafe').textContent = money(safe); $('#cDay').textContent = money(Math.floor(safe / left), 0);
    along.value = d; along.setAttribute('aria-valuetext', `${d} December, ${money(spent)} spent, ${money(Math.floor(safe / left), 0)} a day left`);
    gsap.to(shown, { n: spent, duration: quick ? 0 : .5, overwrite: true, onUpdate: () => $('#cSpent').innerHTML = small(shown.n), onComplete: () => $('#cSpent').innerHTML = small(shown.n) });
  };
  if (still) setDay(TODAY, true);
  else {
    setDay(1, true);
    const run = { d: 1 }, play = gsap.to(run, { d: TODAY, duration: 3, ease: 'power1.inOut', onUpdate: () => setDay(Math.round(run.d)), scrollTrigger: { trigger: '#card', start: 'top 70%' } });
    const mine = () => { play.scrollTrigger?.kill(); play.kill(); };
    along.addEventListener('pointerdown', mine); along.addEventListener('keydown', mine);
    gsap.fromTo('.cardWrap', { rotationY: -20, rotationX: 8 }, { rotationY: 6, rotationX: -2, ease: 'none', scrollTrigger: { trigger: '#month', start: 'top bottom', end: 'bottom top', scrub: .6 } });
    gsap.from('#scales i', { scaleY: 0, duration: 1.6, ease: 'expo.out', stagger: .5, scrollTrigger: { trigger: '#scales', start: 'top 70%' } });
  }
  along.oninput = () => setDay(+along.value);
  // The card leans towards the pointer and the light slides across it
  const card = $('#card'), lean = still ? null : { x: gsap.quickTo(card, 'rotationY', { duration: .7, ease: 'power3' }), y: gsap.quickTo(card, 'rotationX', { duration: .7, ease: 'power3' }) };
  if (lean) {
    $('#month').addEventListener('pointermove', e => { const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; if (e.pointerType === 'mouse') { lean.x((x - .5) * 14); lean.y((.5 - y) * 10); } card.style.setProperty('--x', x * 100 + '%'); card.style.setProperty('--y', y * 100 + '%'); });
    $('#month').addEventListener('pointerleave', () => { lean.x(0); lean.y(0); });
  }

  // ---- The guess
  const g = $('#g'), STEPS = 100, REAL = 219, THEIRS = 86;
  $('#scale .ticks').innerHTML = Array.from({ length: STEPS + 1 }, () => '<i></i>').join('');
  const marks = $$('#scale .ticks i');
  const guess = () => {
    const v = +g.value, at = v / 300 * STEPS;
    marks.forEach((m, i) => { const d = (i - at) / 4; m.classList.toggle('on', i <= at); m.style.setProperty('--h', 26 + i * .28 + 34 * Math.exp(-d * d)); });
    $('#guessed').textContent = money(v, 0); $('#guessed').style.left = `${at}%`; g.setAttribute('aria-valuetext', `${v} dollars a month`);
  };
  g.oninput = guess; guess();
  $('#reveal').onclick = () => {
    const mine = +g.value, box = $('#truth');
    box.innerHTML = `<p><b>$${THEIRS}</b>is what people guessed</p><p class="big"><b id="real">$${REAL}</b>is what they were paying</p><p><b>${money(mine, 0)}</b>is what you said</p>`;
    marks.forEach((m, i) => m.classList.toggle('truth', i / STEPS * 300 > THEIRS && i / STEPS * 300 <= REAL));
    $('#guess').classList.add('told'); ScrollTrigger.refresh();
    if (still) return;
    const n = { v: THEIRS };
    gsap.from('#truth p', { opacity: 0, x: -30, duration: .9, ease: 'expo.out', stagger: .5 });
    gsap.to(n, { v: REAL, duration: 1.6, delay: .6, ease: 'power3.inOut', onStart: () => $('#real').textContent = '$' + THEIRS, onUpdate: () => $('#real').textContent = '$' + Math.round(n.v) });
    gsap.from(marks.filter(m => m.classList.contains('truth')), { scaleY: .1, duration: .5, stagger: .03, delay: .6, ease: 'back.out(2)' });
  };

  // ---- The dial
  const dial = makeDial($('#dial'), { min: 800, max: 5000, step: 50, value: still ? 2000 : 800, onChange(v) {
    const a = Math.max(0, Math.floor((v - 587.99) / 31));
    $('#limitNow').textContent = money(v, 0); $('#dial').setAttribute('aria-valuetext', `${v} dollars a month, ${a} a day`);
    $('#perDay').innerHTML = `<b>${money(a, 0)}</b>a day, after $588 of bills`;
  } });
  if (!still) ScrollTrigger.create({ trigger: '#dial', start: 'top 70%', once: true, onEnter: () => gsap.to(dial.raw, { v: 2000, duration: 1.8, ease: 'power3.inOut', overwrite: true, onUpdate: dial.draw }) });

  // ---- The privacy filter
  const lock = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>';
  const list = [['You', 'Jeweller', 'Gifts', '$240.00', 1], ['Alex', 'Supermarket', 'Groceries', '$142.30'], ['You', 'Taxi', 'Transport', '$24.10', 1], ['Alex', 'Hardware', 'Home', '$60.00']];
  const item = ([who, shop, cat, cost, own], hide, theirs) => `<li class="${own ? 'me' : ''}"><span><b>${hide && own ? 'Someone' : theirs ? (own ? 'Sam' : 'You') : who} at ${shop}</b>${hide && own ? lock + 'Private' : cat}</span><b class="cost">${hide && own ? '<em aria-label="hidden">••••</em>' : cost}</b></li>`;
  let hidden = false;
  const rows = () => { $('#mine').innerHTML = list.map(l => item(l)).join(''); $('#theirs').innerHTML = list.map(l => item(l, hidden, true)).join(''); $('#filter').setAttribute('aria-checked', hidden); };
  rows();
  $('#filter').onclick = () => {
    if (still) { hidden = !hidden; return rows(); }
    const own = $$('#theirs .me');
    gsap.to(own, { rotationX: 90, duration: .2, stagger: .09, ease: 'power2.in', onComplete() { hidden = !hidden; rows(); gsap.from('#theirs .me', { rotationX: -90, duration: .55, stagger: .09, ease: 'back.out(1.6)' }); } });
    $('#filter').setAttribute('aria-checked', !hidden);
  };

  // ---- The price: twelve and twelve months against one line
  const months = $('#months'), TOP = 13;
  $('#chart .cols').innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="height:${(i + 1) * .5 / TOP * 100}%"></i>`).join('');
  $('#chart .once').style.bottom = `${4.99 / TOP * 100}%`;
  const cols = $$('#chart .cols i');
  const cost = () => {
    const m = +months.value, all = m * .5;
    cols.forEach((c, i) => { c.className = i < m ? (i + 1) * .5 > 4.99 ? 'over' : 'on' : ''; });
    months.setAttribute('aria-valuetext', `${m} month${m > 1 ? 's' : ''}, ${money(all)}`);
    $('#verdict').innerHTML = `<b>${m} month${m > 1 ? 's' : ''}</b> of paying monthly comes to ${money(all)}. ${all > 4.99 ? m === 10 ? 'From here on, once is cheaper.' : `Once is cheaper by ${money(all - 4.99)}.` : `Monthly is cheaper by ${money(4.99 - all)}.`}`;
  };
  months.oninput = cost; cost();
  if (!still) gsap.from(cols, { scaleY: 0, duration: .9, stagger: .025, ease: 'expo.out', scrollTrigger: { trigger: '#chart', start: 'top 75%' } });
}
