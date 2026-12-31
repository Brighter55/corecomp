export function round(v) {
  return Math.round(v * 1e6) / 1e6;
}

export function isNum(v) {
  return v != null && Number.isFinite(v);
}

export function niceTicks(min, max, count = 4) {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  let step = Math.pow(10, Math.floor(Math.log(span / count) / Math.LN10));
  const err = span / count / step;
  if (err >= 7.5) step *= 10;
  else if (err >= 3.5) step *= 5;
  else if (err >= 1.5) step *= 2;
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step * 0.5; v += step) ticks.push(round(v));
  return { min: round(lo), max: round(hi), ticks };
}
