// Where the buttons go. On launch day, put the two store pages here.
const GET = { android: 'fincash-48.apk', iphone: 'app/' };

{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const tall = innerWidth <= 820;
  const sea = makeSea($('#hero canvas'), { horizon: .74, size: tall ? .1 : .16, sail: tall ? .12 : .09 });
  const end = makeSea($('#last canvas'), { horizon: tall ? .7 : .72, size: tall ? .12 : .18, sail: tall ? .7 : .76 });
  let was = 0, adding = false; // while someone adds an expense on a phone, the bar stays out of the way
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 6) return; $('.top').classList.toggle('away', y > 90 && (y > was || (tall && adding))); $('.top').classList.toggle('over', y > innerHeight * .55); was = y; }, { passive: true });

  // ---- A month at sea: the sail crosses it, and what was spent adds up behind it.
  // It goes to today by itself, on to the end of the month as the page is scrolled, and anywhere with a finger.
  let spentSoFar = 0;
  const now = new Date(), DAYS = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const named = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][now.getMonth()];
  const bought = [[1, 'Corner market', 72.15, 'Groceries'], [3, 'Coffee cart', 5.5, 'Food'], [6, 'Fuel', 68.75, 'Transport'], [8, 'Bakery', 14.2, 'Food'], [9, 'Garden centre', 64.9, 'Home'], [12, 'Electricity', 142, 'Bills'], [15, 'Corner market', 112.3, 'Groceries'], [17, 'Lunch', 18.5, 'Food'], [19, 'Shoe shop', 84, 'Shopping'], [21, 'Taxi', 24.1, 'Transport'], [22, 'Corner market', 86.4, 'Groceries'], [24, 'Cinema', 31, 'Fun'], [26, 'Pharmacy', 22.8, 'Health'], [28, 'Dinner', 61.45, 'Food']];
  {
    const inset = tall ? .12 : .09, at = d => inset + (d - 1) / (DAYS - 1) * (1 - 2 * inset), put = makeRoller($('#sum')), along = $('#day'), buoy = $('#buoy'), hero = $('#hero');
    const today = Math.min(DAYS, Math.max(now.getDate(), 19)), ship = { x: still ? at(today) : -.12 };
    $('#lights').innerHTML = bought.map(b => `<i style="left:${(b[0] - 1) / (DAYS - 1) * 100}%;--s:${(3 + Math.sqrt(b[2]) * .55).toFixed(1)}px"></i>`).join('');
    const lamps = $$('#lights i'); let shown = -1, last = null, auto = true; // until someone takes the helm
    along.max = DAYS;
    const sail = () => {
      if (sea) sea.sx = ship.x;
      const d = (ship.x - inset) / (1 - 2 * inset) * (DAYS - 1) + 1, past = bought.filter(b => b[0] <= d + .15).length, w = hero.clientWidth;
      buoy.style.transform = `translateX(${Math.min(w - 105, Math.max(105, ship.x * w))}px)`;
      const day = Math.min(DAYS, Math.max(1, Math.round(d))); if (day !== last) { last = day; if (auto) along.value = day; }
      if (past === shown) return;
      const first = shown < 0; shown = past;
      const sum = bought.slice(0, past).reduce((n, b) => n + b[2], 0), b = bought[past - 1];
      put(sum); lamps.forEach((l, i) => l.classList.toggle('on', i < past));
      along.setAttribute('aria-valuetext', `${day} ${named}, $${sum.toFixed(2)} spent`);
      if (!b) { buoy.style.opacity = 0; return; }
      buoy.style.opacity = 1; buoy.children[0].textContent = `${b[0]} ${named}`; buoy.children[1].textContent = `${b[1]}, $${b[2].toFixed(2)}`;
    };
    put(0); sail();
    spentSoFar = bought.filter(b => b[0] <= today).reduce((n, b) => n + b[2], 0);
    let base = today;
    if (!still) {
      if (sea) gsap.to(sea, { rise: 1, duration: 2.4, ease: 'power2.out' });
      const go = gsap.to(ship, { x: at(today), duration: 6, delay: .3, ease: 'power2.inOut', onUpdate: sail });
      const to = gsap.quickTo(ship, 'x', { duration: 1.1, ease: 'power3', onUpdate: sail });
      const steer = d => { go.kill(); to(at(d)); if (sea) { sea.wake = Math.min(1, sea.wake + .1); sea.px = at(d); sea.py = .8; } };
      along.oninput = () => { base = +along.value; auto = false; hero.classList.add('touched'); steer(base); };
      ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom 25%', onUpdate: t => { if (t.progress > .02 || !go.isActive()) auto = true, steer(base + (DAYS - base) * Math.min(1, t.progress * 1.5)); } });
    } else along.oninput = () => { last = +along.value; ship.x = at(last); if (sea) sea.redraw(ship.x); sail(); };
    addEventListener('resize', sail);

    // The Sheet: the same month, newest first. What a visitor adds in the phone below lands here too.
    const cell = t => Object.assign(document.createElement('td'), { textContent: t });
    window.addRow = (day, who, kind, cost, fresh) => {
      const tr = document.createElement('tr'); tr.append(cell(day), cell(who), cell(kind), cell('$' + cost.toFixed(2)));
      if (fresh) tr.className = 'new';
      $('#rows').prepend(tr); while ($('#rows').children.length > 6) $('#rows').lastChild.remove();
    };
    for (const [d, who, cost, kind] of bought.filter(b => b[0] <= today).slice(-6)) addRow(`${d} ${named.slice(0, 3)}`, who, kind, cost);
  }

  // ---- "Writing it down" is written down, letter by letter, as it is scrolled to
  if (!still) {
    const h = $('#write'), text = h.textContent; h.setAttribute('aria-label', text);
    h.innerHTML = text.split(' ').map(w => `<span style="white-space:nowrap" aria-hidden="true">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join(' '); h.classList.add('typing');
    const letters = [...h.querySelectorAll('i')];
    ScrollTrigger.create({ trigger: h, start: 'top 82%', end: 'top 34%', onUpdate: t => { const n = Math.round(t.progress * letters.length); letters.forEach((l, i) => l.classList.toggle('put', i < n)); } });
  }

  // ---- The rest that moves: the last sail comes home, and what was left out is crossed out.
  if (!still) {
    if (end) { const x = end.sx; end.rise = 1; gsap.fromTo(end, { sx: x - .3 }, { sx: x, ease: 'none', scrollTrigger: { trigger: '#last', start: 'top bottom', end: 'bottom bottom', scrub: 1.2 } }); }
    for (const el of $$('.less li:not(.keep) > span')) gsap.fromTo(el, { '--cut': 0 }, { '--cut': 1, duration: .8, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 74%' } });
  }

  // ---- The phone that works: the same questions, in the same order, as in the app
  {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], month = months[new Date().getMonth()];
    $('[data-month]').textContent = month;
    const money = n => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const places = { 'Corner market': 'Groceries', 'Coffee cart': 'Food', 'Taxi': 'Transport', 'Shoe shop': 'Shopping' }, kinds = ['Food', 'Groceries', 'Shopping', 'Transport', 'Bills'];
    const phone = $('#phone'), who = $('#who'), took = $('#took'), n = { v: spentSoFar };
    { const [a, c] = n.v.toFixed(2).split('.'); $('#total').innerHTML = `$${a}<small>.${c}</small>`; }
    let sum = n.v, typed = '', kind = 'Food', began = 0;
    const show = (name, focus) => {
      for (const p of $$('.pg')) p.hidden = p.dataset.pg !== name;
      const page = $(`[data-pg=${name}]`);
      if (!still) gsap.fromTo(page.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .32, ease: 'power3.out', clearProps: 'all' });
      if (focus) $(focus).focus({ preventScroll: true });
    };
    const write = () => { $('#typed').textContent = '$' + (typed || '0'); $('#n1').disabled = !(parseFloat(typed) > 0); };
    const press = k => {
      if (k === 'del') typed = typed.slice(0, -1);
      else if (k === '.') typed = typed.includes('.') ? typed : (typed || '0') + '.';
      else if (/\.\d\d$/.test(typed) || (!typed.includes('.') && typed.length > 3)) return;
      else typed = typed === '0' ? k : typed + k;
      write();
    };
    $('#keys').innerHTML = [...'123456789.0'].map(k => `<button type="button" data-k="${k}"${k === '.' ? ' aria-label="Point"' : ''}>${k}</button>`).join('') + '<button type="button" data-k="del" aria-label="Delete"><svg viewBox="0 0 24 24"><path d="M9 6h12v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5"/></svg></button>';
    $('#keys').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
    phone.addEventListener('keydown', e => {
      if ($('[data-pg=amount]').hidden || e.metaKey || e.ctrlKey) return;
      if (/^[\d.,]$/.test(e.key)) press(e.key.replace(',', '.')); else if (e.key === 'Backspace') press('del'); else if (e.key === 'Enter' && e.target.dataset.k && !$('#n1').disabled) $('#n1').click(); else return;
      e.preventDefault();
    });
    const ideas = () => {
      const t = who.value.trim().toLowerCase();
      $('#ideas').innerHTML = Object.keys(places).filter(p => p.toLowerCase().startsWith(t) && p.toLowerCase() !== t).map(p => `<button type="button">${p}</button>`).join(''); $('#n2').disabled = !t;
    };
    const wheel = () => {
      $('#wheel').innerHTML = kinds.map(k => `<button type="button" role="radio" aria-checked="${k === kind}">${k}</button>`).join('');
    };
    $('#wheel').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.textContent; for (const x of $$('#wheel button')) x.setAttribute('aria-checked', x === b); };
    const picked = () => { kind = places[who.value.trim()] || 'Food'; wheel(); show('what', '#n3'); };
    $('#ideas').onclick = e => { const b = e.target.closest('button'); if (b) { who.value = b.textContent; picked(); } };
    who.oninput = ideas; who.onkeydown = e => { if (e.key === 'Enter' && who.value.trim()) { e.preventDefault(); picked(); } };

    $('#plus').onclick = () => { phone.classList.add('used'); adding = true; if (tall) $('.top').classList.add('away'); began = performance.now(); typed = ''; who.value = ''; write(); ideas(); show('amount', '#keys button'); };
    $('#n1').onclick = () => show('who', matchMedia('(hover: hover)').matches ? '#who' : '#ideas button'); // on a phone, do not throw the keyboard up
    $('#n2').onclick = picked;
    $('#n3').onclick = () => {
      const line = $('#line'), b = t => Object.assign(document.createElement('b'), { textContent: t });
      line.replaceChildren(b(money(parseFloat(typed))), ' to ', b(who.value.trim()), ' for ', b(kind.toLowerCase()), ', ', b('today'), '.'); show('check', '#n4');
    };
    $('#n4').onclick = () => {
      const s = Math.max(1, Math.round((performance.now() - began) / 1000)); sum += parseFloat(typed);
      addRow(`${now.getDate()} ${named.slice(0, 3)}`, who.value.trim(), kind, parseFloat(typed), true); $('#makes').textContent = `That makes ${money(sum)} in ${month}`; show('saved');
      setTimeout(() => {
        show('home'); adding = false;
        const roll = () => { const [a, c] = money(n.v).split('.'); $('#total').innerHTML = `${a}<small>.${c}</small>`; };
        gsap.to(n, { v: sum, duration: still ? 0 : 1, ease: 'power3.out', onUpdate: roll, onComplete: roll });
        took.innerHTML = `<b>${s > 90 ? 'Done.' : s + (s === 1 ? ' second.' : ' seconds.')}</b><p>That is the whole job. The next one is quicker, because the app remembers where you go.</p><button type="button">Add another</button>`;
        took.querySelector('button').onclick = () => { if (tall) phone.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }); $('#plus').click(); };
        if (!still) gsap.from(took.children, { y: 26, opacity: 0, duration: .8, ease: 'expo.out', stagger: .08 });
        ScrollTrigger.refresh(); took.focus({ preventScroll: true }); if (tall) took.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'end' });
      }, still ? 1600 : 1500);
    };
  }

  // ---- What the years cost
  {
    const yrs = $('#yrs'), rows = $$('#others li');
    const say = () => { const y = +yrs.value; $('#yrsNow').textContent = y === 1 ? '1 year' : y + ' years'; yrs.setAttribute('aria-valuetext', $('#yrsNow').textContent);
      for (const r of rows) { const each = +r.dataset.y; if (each) { const v = each * y; r.querySelector('b').textContent = 'US$' + v.toLocaleString('en-AU', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); r.style.setProperty('--w', v / 1090); } else r.style.setProperty('--w', 0); } };
    yrs.oninput = say; say();
    // It shows once by itself that it moves
    if (!still) { const run = { y: 1 }, go = gsap.to(run, { y: 5, duration: 1.8, ease: 'power2.inOut', onUpdate: () => { const v = Math.round(run.y); if (v !== +yrs.value) { yrs.value = v; say(); } }, scrollTrigger: { trigger: yrs, start: 'top 72%', once: true } }); const mine = () => { go.scrollTrigger?.kill(); go.kill(); }; yrs.addEventListener('pointerdown', mine); yrs.addEventListener('keydown', mine); yrs.addEventListener('input', mine); }
  }

  // ---- What a habit comes to
  const things = [['coffee', 5.5, 0], ['lunch', 17, 2], ['takeaway', 38, 3], ['a ride home', 24, 3], ['drinks', 26, 3], ['cigarettes', 45, 2], ['a game', 30, 5]];
  const often = [['every weekday', 260], ['every day', 365], ['twice a week', 104], ['every week', 52], ['every fortnight', 26], ['every month', 12]];
  const what = $('#what'), cost = $('#cost'), when = $('#often'), year = $('#year'), n = { v: 0 };
  what.innerHTML = things.map((x, i) => `<option value="${i}">${x[0]}</option>`).join(''); when.innerHTML = often.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('');
  // Browsers that cannot fit a list or a box to its words by themselves
  const ruler = document.createElement('span'); ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:0;top:0'; ruler.setAttribute('aria-hidden', 'true'); $('.yours .line').append(ruler);
  const fit = (el, text) => { ruler.textContent = text; el.style.width = Math.ceil(ruler.getBoundingClientRect().width) + 2 + 'px'; };
  const say = quick => {
    fit(what, things[what.value][0]); fit(when, often[when.value][0]); fit(cost, cost.value || '0');
    const each = Math.max(0, parseFloat(cost.value.replace(',', '.')) || 0), sum = Math.round(each * often[when.value][1]);
    $('#each').textContent = '$' + each.toLocaleString('en-AU', { minimumFractionDigits: each % 1 ? 2 : 0, maximumFractionDigits: 2 });
    const show = () => year.textContent = '$' + Math.round(n.v).toLocaleString('en-AU');
    gsap.to(n, { v: sum, duration: still || quick ? 0 : .9, ease: 'power3.out', overwrite: true, onUpdate: show, onComplete: show });
  };
  // A year of days, a column for each week. The ones you buy on are lit.
  const lit = [d => d % 7 < 5, () => true, d => d % 7 === 1 || d % 7 === 4, d => d % 7 === 4, d => d % 14 === 4, d => Math.floor((d + 1) * 12 / 365) > Math.floor(d * 12 / 365)];
  const per = 14; // two weeks to a column
  $('#days').setAttribute('viewBox', '0 0 270 140');
  $('#days').innerHTML = Array.from({ length: 365 }, (_, d) => `<circle cx="${Math.floor(d / per) * 10 + 5}" cy="${d % per * 10 + 5}" r="0"/>`).join('');
  const dots = $$('#days circle');
  let seen = still;
  const light = () => {
    if (!seen) return;
    const yes = lit[when.value];
    dots.forEach((c, d) => { const on = yes(d); c.classList.toggle('on', on); gsap.to(c, { attr: { r: on ? 3.1 : .9 }, duration: still ? 0 : .5, delay: still ? 0 : Math.floor(d / per) * .028, ease: 'back.out(2)', overwrite: true }); });
  };
  if (!still) ScrollTrigger.create({ trigger: '#days', start: 'top 85%', once: true, onEnter: () => { seen = true; light(); } });
  const pick = () => { const [, price, k] = things[what.value]; cost.value = price % 1 ? price.toFixed(2) : price; when.value = k; };
  what.onchange = () => { pick(); say(); light(); }; when.onchange = () => { say(); light(); }; cost.oninput = () => say(); cost.onfocus = () => cost.select();
  pick(); say(true); light(); document.fonts.ready.then(() => { say(true); ScrollTrigger.refresh(); }); addEventListener('resize', () => say(true));
}
