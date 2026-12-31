// A month as a scale: a mark for each day, as tall as what is spent by then, warmer the higher it gets.
// Days still to come are pale: what is spent now, with the bills that are due by then.
function makeMonth(canvas, { days, today, top, room = 1 }) {
  const c = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const marks = days.map(v => ({ v, h: still ? 1 : 0, speed: 0, wide: 0 }));
  const state = { at: 0, grown: still ? 1 : 0, held: 0 };
  let W = 0, H = 0, warm, pale, raf = 0, seen = true, last = 0, born = 0;
  const size = () => {
    const b = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = b.width; H = b.height; canvas.width = W * dpr; canvas.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fill = a => { const g = c.createLinearGradient(0, H, 0, H * (1 - room)); for (let i = 0; i <= 9; i++) g.addColorStop(i / 9, heat(i / 9, a)); return g; };
    warm = fill(1); pale = fill(.2); wake();
  };
  const draw = dt => {
    c.clearRect(0, 0, W, H);
    const slot = W / marks.length, k = Math.min(1, dt * 60);
    marks.forEach((m, i) => {
      // Grown one after the other, with a little spring.
      const goal = state.grown * marks.length > i ? 1 : 0;
      if (still) m.h = goal; else { m.speed += ((goal - m.h) * .055 - m.speed * .2) * k; m.h += m.speed * k; }
      const d = i - state.at, near = Math.exp(-d * d / 3.2);
      m.wide += (near - m.wide) * (still ? 1 : .22 * k);
      const w = slot * (.3 + .4 * m.wide), h = Math.max(w, H * room * m.v / top * m.h), x = slot * (i + .5);
      c.beginPath(); c.roundRect(x - w / 2, H - h, w, h, w / 2);
      c.fillStyle = i <= today ? warm : pale; c.fill();
      if (i > today && m.wide > .02) { c.globalAlpha = m.wide * .7; c.fillStyle = warm; c.fill(); c.globalAlpha = 1; }
    });
  };
  const frame = now => { raf = 0; if (!seen || document.hidden) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; draw(dt || .016); if (performance.now() - born < 1600) raf = requestAnimationFrame(frame); else last = 0; };
  function wake() { born = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas);
  return Object.assign(state, { wake });
}
