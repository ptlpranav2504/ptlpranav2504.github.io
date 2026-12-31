// An amount whose digits roll to their new value, like the counter on an old till.
function makeRoller(el) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, reel = '<i>' + [...'0123456789'].join('<br>') + '</i>';
  let was = '';
  el.classList.add('roller'); el.setAttribute('role', 'img');
  return (n, cents = 2) => {
    const text = '$' + n.toLocaleString('en-AU', { minimumFractionDigits: cents, maximumFractionDigits: cents });
    if (text === was) return;
    el.setAttribute('aria-label', text);
    const shape = text.replace(/\d/g, '0');
    if (shape !== was.replace(/\d/g, '0')) {
      // Another digit: keep the ones there are, counted from the right, so they roll on.
      const old = [...el.querySelectorAll('b')].map(b => b.firstChild.style.transform).reverse(), [whole, rest] = shape.split('.');
      const part = s => [...s].map(c => c === '0' ? `<b>${reel}</b>` : `<u>${c}</u>`).join('');
      el.innerHTML = part(whole) + (rest ? `<small>${part('.' + rest)}</small>` : '');
      [...el.querySelectorAll('b')].reverse().forEach((b, i) => { if (old[i]) b.firstChild.style.transform = old[i]; });
      if (!still) el.offsetWidth;
    }
    was = text;
    const digits = text.replace(/\D/g, '');
    el.querySelectorAll('b').forEach((b, i) => { b.firstChild.style.transform = `translateY(${-digits[i] * 10}%)`; });
  };
}
