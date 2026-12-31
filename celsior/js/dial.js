/* A dial that clicks from notch to notch. No framework.
   Ported from "Detent Dial" by @dorianbaffier, Kokonut UI (https://kokonutui.com).
   Copyright (c) 2025 kokonutUI, MIT License: see js/LICENSE-kokonutui.txt */
function makeDial(root, { min, max, step, value, onChange }) {
  const SWEEP = 270, START = -135, OVERSHOOT = 16, PULL = .65, TICKS = 84, WAVE = 20, WIDTH = 13, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = root.querySelector('svg'), knob = root.querySelector('.knob'), range = max - min, raw = { v: value };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), snap = v => Math.round((v - min) / step) * step + min, damp = d => OVERSHOOT * (1 - Math.exp(-d / OVERSHOOT));
  const lines = Array.from({ length: TICKS + 1 }, () => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); svg.append(l); return l; });
  let now = null, drag = null;
  const draw = () => {
    const per = SWEEP / range, r = raw.v;
    let angle;
    if (r < min) angle = START - damp((min - r) * per); else if (r > max) angle = START + SWEEP + damp((r - max) * per);
    else { const notch = snap(r); angle = START + (notch + (r - notch) * (1 - PULL) - min) * per; }
    knob.style.transform = `rotate(${angle}deg)`;
    lines.forEach((l, i) => {
      const a = START + i / TICKS * SWEEP, d = (a - angle) / WIDTH, len = (i % 7 ? 14 : 22) + WAVE * Math.exp(-d * d), R = 194, rad = a * Math.PI / 180, on = a <= angle + .5;
      l.setAttribute('x1', 200 + (R - len) * Math.sin(rad)); l.setAttribute('y1', 200 - (R - len) * Math.cos(rad)); l.setAttribute('x2', 200 + R * Math.sin(rad)); l.setAttribute('y2', 200 - R * Math.cos(rad));
      l.style.stroke = on ? heat(i / TICKS) : '';
    });
    const next = clamp(snap(r), min, max);
    if (next !== now) { if (now !== null && drag?.touch) navigator.vibrate?.(2); now = next; root.setAttribute('aria-valuenow', next); onChange(next); }
  };
  const settle = (v, speed = 0) => gsap.to(raw, { v, duration: still ? 0 : speed ? .9 : .45, ease: speed ? 'power3.out' : 'back.out(2)', overwrite: true, onUpdate: draw, onComplete: draw });
  const angleAt = e => { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; return [Math.atan2(dx, -dy) * 180 / Math.PI, Math.hypot(dx, dy)]; };
  root.addEventListener('pointerdown', e => {
    if (e.button) return;
    gsap.killTweensOf(raw); root.setPointerCapture(e.pointerId);
    const b = root.getBoundingClientRect(); drag = { x: b.left + b.width / 2, y: b.top + b.height / 2, touch: e.pointerType === 'touch', past: [{ t: e.timeStamp, v: raw.v }] };
    drag.last = angleAt(e)[0]; root.classList.add('held');
  });
  root.addEventListener('pointermove', e => {
    if (!drag) return;
    const [a, d] = angleAt(e); let by = a - drag.last; drag.last = a;
    if (d < 16) return;
    by = by > 180 ? by - 360 : by < -180 ? by + 360 : by;
    raw.v += by / SWEEP * range; drag.past.push({ t: e.timeStamp, v: raw.v }); while (drag.past.length > 2 && e.timeStamp - drag.past[0].t > 80) drag.past.shift();
    draw();
  });
  const up = e => {
    if (!drag) return;
    const a = drag.past[0], b = drag.past.at(-1), time = (b.t - a.t) / 1000, speed = time > 0 && e.timeStamp - b.t < 80 ? (b.v - a.v) / time : 0;
    drag = null; root.classList.remove('held');
    const flick = Math.abs(speed) > range * .4;
    settle(clamp(snap(raw.v + (flick ? speed * .3 : 0)), min, max), flick ? speed : 0);
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('keydown', e => {
    const by = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 5, PageDown: -step * 5, Home: min - now, End: max - now }[e.key];
    if (by === undefined) return;
    e.preventDefault(); gsap.killTweensOf(raw); raw.v = clamp(now + by, min, max); draw();
  });
  draw();
  return { settle, raw, draw };
}
