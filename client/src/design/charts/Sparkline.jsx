import { isNum, round } from "./chartUtils.js";

export default function Sparkline({ values = [], color = "var(--chart-up)", width = 90, height = 38, className }) {
  const vals = values.filter(isNum);
  if (!vals.length) return null;

  const pad = 4;
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = Math.max(1, vals.length - 1);
  const pts = vals.map((v, i) => [
    pad + (i / span) * (width - pad * 2),
    pad + ((max - v) / (max - min)) * (height - pad * 2),
  ]);
  const d = pts.map((pt, i) => `${i ? "L" : "M"}${round(pt[0])} ${round(pt[1])}`).join(" ");
  const last = pts[pts.length - 1];

  return (
    <svg className={className} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={round(last[0])} cy={round(last[1])} r="2.3" fill={color} />
    </svg>
  );
}
