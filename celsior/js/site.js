// Where the buttons go. On launch day, put the two store pages here.
const GET = { android: 'celsior-48.apk', iphone: 'app/' };

{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = (n, cents = 2) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: cents, maximumFractionDigits: cents });

  // ---- The button: the Android app, or on an iPhone the test version for the Home Screen.
  const iphone = /iPhone|iPad/.test(navigator.userAgent);
  for (const a of $$('[data-get]')) {
    a.href = iphone ? GET.iphone : GET.android;
    if (iphone) a.textContent = a.closest('.top') ? 'Get it' : 'Add to your iPhone';
  }
  // A link to a question opens it
  const open = () => { const q = location.hash && $(location.hash); if (q && q.matches('details')) { q.open = true; q.scrollIntoView({ block: 'center' }); } };
  addEventListener('hashchange', open); addEventListener('load', open);
  for (const a of $$('a[href="#install"]')) a.addEventListener('click', () => setTimeout(open));

  gsap.registerPlugin(ScrollTrigger);
  let was = 0;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 6) return; $('.top').classList.toggle('away', y > was && y > 90); $('.top').classList.toggle('over', y > innerHeight * .55); was = y; }, { passive: true });

  document.fonts.ready.then(() => ScrollTrigger.refresh());

  // ---- The month, with made-up but ordinary spending. It runs to today by itself, on to the end as the page is
  // scrolled, and to any day with a finger.
  const today0 = new Date(), DAYS = new Date(today0.getFullYear(), today0.getMonth() + 1, 0).getDate();
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][today0.getMonth()], short = month.slice(0, 3);
  const bought = [[1, 'Groceries', 72.15], [3, 'Food', 14.5], [4, 'Transport', 68.75], [6, 'Shopping', 98.6], [8, 'Food', 26.2], [9, 'Home', 64.9], [11, 'Groceries', 112.3], [12, 'Bills', 142], [14, 'Food', 18.5], [15, 'Transport', 24.1], [17, 'Shopping', 129.95], [18, 'Groceries', 86.4], [19, 'Food', 61.45]];
  const due = [[23, 22.99], [25, 45], [27, 520]], LIMIT = 1800, TODAY = Math.min(DAYS - 9, Math.max(19, Math.min(20, today0.getDate())));
  const spent = d => bought.reduce((n, b) => n + (b[0] <= d ? b[2] : 0), 0), bills = d => due.reduce((n, b) => n + (b[0] <= d ? b[1] : 0), 0);
  const totals = Array.from({ length: DAYS }, (_, i) => spent(i + 1) + bills(i + 1));
  {
    const hero = $('#hero'), box = $('#month'), now = $('#now'), along = $('#day'), put = makeRoller($('#sum')), tall = innerWidth <= 900;
    const view = makeMonth($('#month canvas'), { days: totals, today: TODAY - 1, top: totals[DAYS - 1], room: tall ? .62 : .64 });
    const hand = { d: still ? TODAY : 1 };
    let last = 0, base = TODAY, auto = true; // until someone moves it
    along.max = DAYS; $('#first').textContent = `1 ${short}`; $('#lastDay').textContent = `${DAYS} ${short}`;
    const place = () => {
      view.at = hand.d - 1; view.wake();
      const day = Math.min(DAYS, Math.max(1, Math.round(hand.d))), w = box.clientWidth, pad = parseFloat(getComputedStyle(hero).getPropertyValue('--pad')) || 0, wide = now.offsetWidth;
      const inset = $('#month canvas').offsetLeft, x = inset + (w - 2 * inset) * (hand.d - .5) / DAYS;
      now.style.transform = `translateX(${Math.min(w - wide - inset - 8, Math.max(inset + pad, x - wide * (hand.d / DAYS)))}px)`;
      if (day === last) return;
      last = day; if (auto) along.value = day;
      const sum = totals[day - 1], a = Math.max(0, Math.floor((LIMIT - spent(day) - bills(DAYS)) / (DAYS + 1 - day)));
      put(sum);
      const say = day <= TODAY ? `spent by ${day} ${month}, ${money(a, 0)} a day is safe` : `by ${day} ${month}, with the bills that are coming`;
      $('#then').textContent = say; along.setAttribute('aria-valuetext', `${money(sum)} ${say}`);
    };
    put(totals[Math.round(hand.d) - 1]); place(); addEventListener('resize', place); document.fonts.ready.then(place);
    if (still) along.oninput = () => { hand.d = +along.value; place(); };
    else {
      gsap.to(view, { grown: 1.02, duration: 1.5, ease: 'power1.inOut', onUpdate: view.wake });
      const go = gsap.to(hand, { d: TODAY, duration: 2.6, delay: .25, ease: 'power2.inOut', onUpdate: place });
      const to = gsap.quickTo(hand, 'd', { duration: .55, ease: 'power3', onUpdate: place });
      const steer = d => { go.kill(); to(d); };
      along.oninput = () => { base = +along.value; auto = false; steer(base); };
      if (matchMedia('(hover: hover)').matches) box.addEventListener('pointermove', e => { const b = $('#month canvas').getBoundingClientRect(); base = Math.min(DAYS, Math.max(1, (e.clientX - b.left) / b.width * DAYS + .5)); auto = true; steer(base); });
      ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom 30%', onUpdate: t => { if (t.progress > .02 || !go.isActive()) auto = true, steer(base + (DAYS - base) * Math.min(1, t.progress * 1.5)); } });
    }
    const end = makeMonth($('#last canvas'), { days: totals, today: DAYS, top: totals[DAYS - 1], room: .96 }); end.at = -9;
    if (!still) { end.grown = 0; ScrollTrigger.create({ trigger: '#last', start: 'top 75%', end: 'bottom bottom', onUpdate: t => { end.grown = t.progress * 1.15; end.at = t.progress * (DAYS - 1); end.wake(); } });
      $('#last').addEventListener('pointermove', e => { const b = $('#last canvas').getBoundingClientRect(); gsap.to(end, { at: (e.clientX - b.left) / b.width * DAYS - .5, duration: .5, overwrite: 'auto', onUpdate: end.wake }); }); }
  }

  // ---- The same month by category: one line, wide where the money went
  {
    const by = {}; for (const [, k, v] of bought) by[k] = (by[k] || 0) + v;
    const parts = Object.entries(by).sort((a, b) => b[1] - a[1]), most = parts[0][1], box = $('#line'), tall = innerWidth <= 900;
    for (const [name, v] of parts) {
      const t = v / most, p = document.createElement('p');
      p.style.setProperty('--h', `${Math.round((tall ? 74 : 110) + (tall ? 90 : 190) * Math.sqrt(t))}px`); p.style.setProperty('--w', `${(tall ? 30 : 26) * t}vw`);
      p.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill="${heat((v - parts.at(-1)[1]) / (most - parts.at(-1)[1]))}" d="M50 0C50 25 0 25 0 50C0 75 50 75 50 100C50 75 100 75 100 50C100 25 50 25 50 0Z"/></svg><span>${name}<b>${money(v)}</b></span>`;
      box.append(p);
      if (still) continue;
      const n = { v: 0 }, b = p.querySelector('b'), line = gsap.timeline({ scrollTrigger: { trigger: p, start: 'top 82%', end: 'center 52%', scrub: .5 } });
      line.fromTo(p.querySelector('path'), { scaleX: 0, transformOrigin: '50% 50%' }, { scaleX: 1, ease: 'power2.out', duration: 1 }).to(n, { v, duration: 1, ease: 'none', onUpdate: () => b.textContent = money(n.v) }, 0);
    }
    if (!still) { gsap.fromTo('.run', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top 72%', end: 'bottom 60%', scrub: .3 } }); gsap.from('#scales i', { scaleY: 0, duration: 1.1, ease: 'expo.out', stagger: .25, scrollTrigger: { trigger: '#scales', start: 'top 75%' } }); }
  }

  // ---- The guess
  const g = $('#g'), STEPS = 100, REAL = 219, THEIRS = 86;
  $('#scale .ticks').innerHTML = Array.from({ length: STEPS + 1 }, () => '<i></i>').join('');
  const marks = $$('#scale .ticks i'); marks.forEach((m, i) => m.style.setProperty('--c', heat(i / STEPS)));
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
  const cols = $$('#chart .cols i'); cols.forEach((c, i) => c.style.setProperty('--c', heat((i - 3) / 18)));
  const cost = () => {
    const m = +months.value, all = m * .5;
    cols.forEach((c, i) => { c.className = i < m ? (i + 1) * .5 > 4.99 ? 'over' : 'on' : ''; });
    months.setAttribute('aria-valuetext', `${m} month${m > 1 ? 's' : ''}, ${money(all)}`);
    $('#verdict').innerHTML = `<b>${m} month${m > 1 ? 's' : ''}</b> of paying monthly comes to ${money(all)}. ${all > 4.99 ? m === 10 ? 'From here on, once is cheaper.' : `Once is cheaper by ${money(all - 4.99)}.` : `Monthly is cheaper by ${money(4.99 - all)}.`}`;
  };
  months.oninput = cost; cost();
  if (!still) gsap.from(cols, { scaleY: 0, duration: .9, stagger: .025, ease: 'expo.out', scrollTrigger: { trigger: '#chart', start: 'top 75%' } });
}
