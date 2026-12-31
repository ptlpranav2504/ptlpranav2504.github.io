// Celsior's colours: the more money, the warmer.
const HEAT = [[28, 92, 255], [123, 63, 242], [240, 53, 107], [255, 122, 26]];
function heat(t, a = 1) {
  const x = Math.min(1, Math.max(0, t)) * 3, i = Math.min(2, Math.floor(x)), f = x - i;
  return `rgba(${HEAT[i].map((v, k) => Math.round(v + (HEAT[i + 1][k] - v) * f)).join(',')},${a})`;
}
