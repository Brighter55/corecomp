export function round(v) {
  return Math.round(v * 1e6) / 1e6;
}

export function isNum(v) {
  return v != null && Number.isFinite(v);
}

// Axis labels render at 11px in SVG viewBox units. Estimate their width so
// label spacing follows the available pixels instead of a fixed label count.
const AXIS_FONT_SIZE = 11;
const AXIS_CHAR_WIDTH_EM = 0.64;
const AXIS_LABEL_GAP = 8;

export function estimateAxisLabelWidth(text) {
  return String(text ?? "").length * AXIS_FONT_SIZE * AXIS_CHAR_WIDTH_EM;
}

// Step through categories (1 = label every category) so neighbouring labels
// keep AXIS_LABEL_GAP between them. maxLabels remains an upper cap.
export function xLabelStep(labels, spacing, maxLabels = Infinity) {
  if (!labels.length) return 1;
  const widest = Math.max(...labels.map(estimateAxisLabelWidth));
  const widthStep = Math.ceil((widest + AXIS_LABEL_GAP) / Math.max(spacing, 1e-9));
  const countStep = Number.isFinite(maxLabels) ? Math.ceil(labels.length / Math.max(1, maxLabels)) : 1;
  return Math.max(1, widthStep, countStep);
}

// Largest tick count up to `requested` whose evenly spaced labels fit plotW.
export function fitXLabelCount(labels, plotW, requested) {
  const count = Math.max(2, requested);
  if (count <= 2) return count;
  const widest = Math.max(0, ...labels.map(estimateAxisLabelWidth));
  const minSpacing = widest + AXIS_LABEL_GAP;
  let fit = count;
  while (fit > 2 && plotW / (fit - 1) < minSpacing) fit -= 1;
  return fit;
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
