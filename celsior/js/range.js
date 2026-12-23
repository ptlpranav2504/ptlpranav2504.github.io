// A mountain range made of a year: twelve rows, one for each month, with a line of light for every day.
function makeRange(canvas, { peak = .36, horizon = .58, small = [.19, .76] } = {}) {
  const c = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // Not real spending: hills added together, with a little of the mess of ordinary days.
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const hills = [[21, 6.4, 6.2, 2.5, 1], [7, 8.6, 5, 2.2, .82], [29, 9.4, 5, 2.4, .7], [13, 3.4, 4.4, 1.5, .4], [27, 2.6, 4, 1.4, .36], [2, 4.6, 4, 1.8, .42]];
  const days = [];
  for (let month = 11; month >= 0; month--) for (let d = 1, n = new Date(2026, month + 1, 0).getDate(); d <= n; d++) {
    const row = 11 - month;
    let h = .09 + .05 * Math.sin(d * .5 + row);
    for (const [x, z, w, dz, top] of hills) h += top * Math.exp(-(((d - x) / w) ** 2) - ((row - z) / dz) ** 2);
    h *= .72 + rand() * .5;
    days.push({ row, d, name: `${d} ${names[month]}`, cost: Math.round(h * 210 + rand() * 9), h, x: (d - 15.5) / 15.5, now: 0, lit: 0 });
  }
  days.sort((a, b) => b.row - a.row);
  // One soft line, drawn once and stretched for each day.
  const line = document.createElement('canvas'); line.width = 8; line.height = 256;
  { const g = line.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#fff'); f.addColorStop(.12, '#ffffffd0'); f.addColorStop(1, '#ffffff08'); g.fillStyle = f; g.beginPath(); g.roundRect(0, 0, 8, 256, 4); g.fill(); }
  const glow = document.createElement('canvas'); glow.width = glow.height = 128;
  { const g = glow.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, '#ffffff66'); f.addColorStop(.3, '#ffffff1c'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); }
  let W = 0, H = 0, raf = 0, seen = true, born = 0, hover = null, mx = -1, my = -1;
  const place = () => {
    const [up, sky] = W < 900 ? small : [peak, horizon];
    const wide = W < 700 ? 1.2 : .72;
    for (const p of days) {
      const s = 1 / (1 + p.row * .2);
      p.s = s; p.px = W / 2 + p.x * W * wide * s; p.py = H * sky + H * (.97 - sky) * s; p.ph = p.h * H * up * (.62 + p.row * .035); p.w = Math.max(1.1, Math.min(W, 1500) * .0052 * s);
    }
  };
  const draw = t => {
    c.clearRect(0, 0, W, H);
    hover = null;
    let near = 44;
    if (mx >= 0) for (const p of days) {
      const top = p.py - p.ph, d = Math.hypot(p.px - mx, Math.max(0, top - my, my - p.py)) + (11 - p.row) * -.2;
      p.near = Math.exp(-((p.px - mx) ** 2 + Math.max(0, top - my, my - p.py) ** 2) / 9000);
      if (d < near) { near = d; hover = p; }
    } else for (const p of days) p.near = 0;
    // The sun goes slowly from one side to the other.
    const sun = Math.sin(t * .22) * .9;
    for (const p of days) {
      const up = still ? 1 : Math.min(1, Math.max(0, (t - .1 - p.row * .07 - Math.abs(p.x) * .4) / 1.5)), grown = 1 - (1 - up) ** 4;
      p.lit += ((p === hover ? 1 : p.near * .6) - p.lit) * .16;
      const h = Math.max(2, p.ph * grown * (1 + p.lit * .14)), x = p.px;
      const light = .36 + .64 * Math.exp(-((p.x - sun) ** 2) / .32);
      c.globalAlpha = Math.min(1, (light + p.lit * .7) * (1.12 - p.row * .055)) * Math.min(1, grown * 2);
      c.drawImage(line, x - p.w / 2, p.py - h, p.w, h);
      if (p.lit > .5) { c.globalAlpha = p.lit * .9; const r = 46 * (.6 + p.s); c.drawImage(glow, x - r, p.py - h - r, r * 2, r * 2); }
    }
    if (hover) {
      const p = hover, y = p.py - p.ph * 1.14 - 16, size = W < 700 ? 21 : 26;
      c.globalAlpha = p.lit; c.font = `650 ${size}px Bricolage, sans-serif`;
      const a = '$' + p.cost, w1 = c.measureText(a).width; c.font = `500 ${size * .62}px Mona, sans-serif`; const w2 = c.measureText(p.name).width, w = Math.max(w1, w2), x = Math.min(W - w / 2 - 20, Math.max(w / 2 + 20, p.px));
      c.textAlign = 'center'; c.fillStyle = '#000'; c.shadowColor = '#000'; c.shadowBlur = 18; c.beginPath(); c.roundRect(x - w / 2 - 12, y - size * 1.9, w + 24, size * 2.05, 14); c.globalAlpha = p.lit * .8; c.fill(); c.shadowBlur = 0;
      c.globalAlpha = p.lit; c.fillStyle = '#fff'; c.fillText(p.name, x, y - 4); c.font = `650 ${size}px Bricolage, sans-serif`; c.fillText(a, x, y - size * .82);
    }
    c.globalAlpha = 1;
  };
  const frame = now => { raf = 0; if (!born) born = now; if (!seen || document.hidden) return; draw((now - born) / 1000); if (!still || mx >= 0 || days.some(p => p.lit > .02)) raf = requestAnimationFrame(frame); };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const size = () => { const b = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75); W = b.width; H = b.height; canvas.width = W * dpr; canvas.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); place(); wake(); };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  const root = canvas.parentElement;
  const move = e => { const b = canvas.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; if (e.target.closest?.('a')) mx = -1; wake(); };
  root.addEventListener('pointermove', move); root.addEventListener('pointerdown', move);
  root.addEventListener('pointerleave', () => { mx = -1; wake(); });
}
