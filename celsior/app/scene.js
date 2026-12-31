// The first thing anyone sees, the same as in the phone app (lib/simple/opening.dart): Fincash's sail on a calm sea, or
// Celsior's dial warming up.
(() => {
  const c = document.getElementById('scene'), g = c.getContext('2d'), sea = c.dataset.app === 'fincash', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HEAT = [[28, 92, 255], [123, 63, 242], [240, 53, 107], [255, 122, 26]], out = t => t >= 1 ? 1 : 1 - 2 ** (-10 * Math.max(0, t));
  const mix = (a, b, f) => a.map((v, k) => v + (b[k] - v) * f), heat = t => { const x = t * 3, i = Math.min(2, Math.floor(x)); return mix(HEAT[i], HEAT[i + 1], x - i); };
  const sail = new Path2D('M14 77C38 69 52 43 56 11C64 39 80 62 94 77Z');
  let W, H, began = 0;
  const size = () => { const d = Math.min(3, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const draw = (time, more) => {
    g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    if (sea) {
      const k = 1.06, left = W / 2 - 53, top = H / 2 - 53, mid = left + 54 * k, water = top + 90 * k, drawn = out(time / .42), rough = (1 - time) ** 2, travel = 9 * (1 - rough) + more * .55;
      for (const [row, light] of [[0, 1], [1, .34], [2, .13]]) {
        const high = (3.4 + 5 * rough) * (1 - row * .16), y = water + row * 15, wide = drawn * W * .62 * (1 - row * .16);
        if (wide <= 0) continue;
        const f = g.createLinearGradient(mid - wide, 0, mid + wide, 0); f.addColorStop(0, '#fff0'); f.addColorStop(.42, `rgba(255,255,255,${light})`); f.addColorStop(.58, `rgba(255,255,255,${light})`); f.addColorStop(1, '#fff0');
        g.strokeStyle = f; g.lineWidth = row ? 2 : 3; g.beginPath();
        for (let x = -4; x <= W + 4; x += 4) { const a = (x - mid) / (8.6 + row * 2.2) - travel * (1 - row * .22) + row * 1.9; g.lineTo(x, y - high * (.72 * Math.sin(a) + .42 * Math.sin(a * .43 + 1.1))); }
        g.stroke();
      }
      g.save(); g.translate(mid, water + Math.sin(travel) * (5 * rough * drawn + .8 * Math.min(1, more))); g.rotate(Math.sin(travel * .8) * (.07 * rough * drawn + .012 * Math.min(1, more))); g.scale(k, k); g.translate(-54, -90); g.fillStyle = '#fff'; g.fill(sail); g.restore();
    } else {
      const n = 17, k = 128 / 748, x = W / 2 + 38 * k, y = H / 2;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), a = (48 + 264 * t) * Math.PI / 180, wx = Math.cos(a), wy = Math.sin(a), outer = 344.2 + 18.1 * wx, warm = Math.min(1, Math.max(0, (time - .3 * t) / .16));
        const push = 44 * Math.sin(warm * Math.PI) * (1 - time) + 14 * Math.max(0, Math.sin(more * 1.3 - t * 3)) ** 6 * Math.min(1, more), from = (outer - 18 - 153.6 * t) * k, to = (outer + push) * k;
        g.strokeStyle = `rgb(${mix([0, 0, 0], heat(t), warm)})`; g.lineWidth = 34 * k; g.beginPath(); g.moveTo(x + wx * from, y + wy * from); g.lineTo(x + wx * to, y + wy * to); g.stroke();
      }
    }
  };
  const frame = now => {
    if (document.getElementById('start').hidden) { began = 0; return; }
    began ||= now; const s = (now - began) / 1000; draw(still ? 1 : Math.min(1, s / 1.8), still ? 0 : Math.max(0, s - 1.8));
    if (!still) requestAnimationFrame(frame);
  };
  size(); addEventListener('resize', () => { size(); if (still) draw(1, 0); });
  new MutationObserver(() => { if (!document.getElementById('start').hidden && !began) requestAnimationFrame(frame); }).observe(document.getElementById('start'), { attributes: true, attributeFilter: ['hidden'] });
  requestAnimationFrame(frame);
  // In Safari on an iPhone: where the button is that puts it on the Home Screen.
  const add = document.getElementById('add'), how = document.getElementById('how');
  add.addEventListener('click', () => { how.hidden = false; add.hidden = true; });
})();
