import { useId, useRef, useState } from "react";
import ChartTip from "./ChartTip.jsx";
import { fitXLabelCount, isNum, niceTicks, round } from "./chartUtils.js";
import { useChartTip } from "./useChartTip.js";

export default function LineChart({
  series: rawSeries = [],
  labels = [],
  width = 760,
  height = 240,
  padL = 56,
  padR = 18,
  padT = 16,
  padB = 34,
  zeroLine = false,
  domain,
  ticks,
  yTicks = 4,
  padY = 0.06,
  beginAtZero = false,
  hideAxis = false,
  xTicks = 4,
  axisFormat,
  format,
  tipFormat,
  xFormat,
  tipTitle,
  showLine = true,
  pointRadius = 0,
  label = "Line chart",
  empty = "No chart data yet.",
}) {
  const gradientId = useId().replace(/:/g, "");
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);
  const { show, hide, tip } = useChartTip();

  const series = rawSeries.filter((s) => s && s.values && s.values.length);
  if (!series.length) return <div className="chart-empty">{empty}</div>;

  const n = series[0].values.length;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const all = [];
  series.forEach((s) => s.values.forEach((v) => { if (isNum(v)) all.push(v); }));
  if (!all.length) all.push(0, 1);
  if (zeroLine) all.push(0);
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }

  let tickList = ticks;
  if (domain) {
    [lo, hi] = domain;
  } else if (ticks) {
    lo = Math.min(lo, ticks[0]);
    hi = Math.max(hi, ticks[ticks.length - 1]);
  } else {
    const span = hi - lo;
    let scale = niceTicks(lo - span * padY, hi + span * padY, yTicks);
    if (beginAtZero && scale.min > 0) scale = niceTicks(0, scale.max, yTicks);
    lo = scale.min;
    hi = scale.max;
    tickList = scale.ticks;
  }
  if (!tickList) tickList = [lo, round(lo + (hi - lo) / 2), hi];

  const axisFmt = axisFormat || format || ((v) => String(round(v)));
  const tipFmt = tipFormat || format || axisFmt;
  const x = (i) => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v) => padT + ((hi - v) / (hi - lo)) * plotH;

  const grid = [];
  tickList.forEach((t) => {
    if (t < lo - 1e-9 || t > hi + 1e-9) return;
    const yy = y(t);
    const isZero = zeroLine && Math.abs(t) < 1e-9;
    grid.push(
      <line
        key={`grid-${t}`}
        className="cc-grid"
        x1={padL}
        x2={width - padR}
        y1={round(yy)}
        y2={round(yy)}
        strokeDasharray={isZero ? "4 4" : undefined}
      />,
    );
    if (!hideAxis) {
      grid.push(
        <text
          key={`ylabel-${t}`}
          className={`cc-axis-label${isZero ? " cc-axis-label--zero" : ""}`}
          x={padL - 8}
          y={round(yy)}
          dy="0.34em"
          textAnchor="end"
        >
          {axisFmt(t)}
        </text>,
      );
    }
  });

  const formattedLabels = labels.map((label, i) => (xFormat ? xFormat(label, i) : (label || "")));
  let xIdxs;
  if (n === 1) {
    xIdxs = [0];
  } else {
    const count = fitXLabelCount(formattedLabels, plotW, Math.min(xTicks, n));
    xIdxs = [];
    for (let k = 0; k < count; k += 1) xIdxs.push(Math.round((k * (n - 1)) / (count - 1)));
    xIdxs = xIdxs.filter((v, i, arr) => arr.indexOf(v) === i);
  }
  xIdxs.forEach((i, j) => {
    const anchor = xIdxs.length > 1 && j === 0 ? "start" : xIdxs.length > 1 && j === xIdxs.length - 1 ? "end" : "middle";
    grid.push(
      <text key={`xlabel-${i}`} className="cc-axis-label" x={round(x(i))} y={height - 10} textAnchor={anchor}>
        {formattedLabels[i]}
      </text>,
    );
  });

  const defs = [];
  const marks = [];
  series.forEach((s, si) => {
    const color = s.color || "var(--chart-up)";
    const pts = [];
    s.values.forEach((v, i) => { if (isNum(v)) pts.push([x(i), y(v)]); });
    if (!pts.length) return;
    const d = pts.map((p, i) => `${i ? "L" : "M"}${round(p[0])} ${round(p[1])}`).join(" ");
    if (s.area && showLine) {
      const gid = `${gradientId}-${si}`;
      const base = zeroLine ? Math.min(Math.max(y(0), padT), padT + plotH) : padT + plotH;
      defs.push(
        <linearGradient key={gid} id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>,
      );
      marks.push(
        <path
          key={`${gid}-area`}
          d={`${d} L${round(pts[pts.length - 1][0])} ${round(base)} L${round(pts[0][0])} ${round(base)} Z`}
          fill={`url(#${gid})`}
          stroke="none"
        />,
      );
    }
    if (showLine) {
      marks.push(
        <path
          key={`${gradientId}-line-${si}`}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={s.width || (s.dash ? 1.6 : 2.2)}
          strokeDasharray={s.dash ? "5 5" : undefined}
          strokeLinejoin="round"
          strokeLinecap="round"
        />,
      );
    }
    // Dots-only mode: one marker per valid value, with no connecting line
    // (a scatter plot for series like reported EPS).
    const radius = s.pointRadius ?? pointRadius;
    if (radius > 0) {
      pts.forEach((p, i) => {
        marks.push(
          <circle
            key={`${gradientId}-dot-${si}-${i}`}
            className="cc-dot"
            cx={round(p[0])}
            cy={round(p[1])}
            r={radius}
            fill={color}
            stroke="#fff"
            strokeWidth="1.6"
          />,
        );
      });
    }
  });

  function indexAt(event) {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return null;
    const vx = ((event.clientX - rect.left) / rect.width) * width;
    if (vx < padL - 4 || vx > width - padR + 4) return null;
    const f = (vx - padL) / plotW;
    return Math.max(0, Math.min(n - 1, Math.round(f * (n - 1))));
  }

  function showAt(i) {
    const svg = svgRef.current;
    if (!svg) return;
    setActive(i);
    let topY = padT + plotH;
    series.forEach((s) => {
      const v = s.values[i];
      if (isNum(v)) topY = Math.min(topY, y(v));
    });
    const rows = series.map((s) => {
      const v = s.values[i];
      return {
        label: s.label || "",
        value: isNum(v) ? (s.tipFormat || tipFmt)(v) : "\u2014",
        color: s.color || "var(--chart-up)",
      };
    });
    const rect = svg.getBoundingClientRect();
    const px = rect.left + (x(i) / width) * rect.width;
    const py = rect.top + (topY / height) * rect.height;
    show(tipTitle ? tipTitle(i) : (labels[i] || ""), rows, px, py - 8);
  }

  function handlePointer(event) {
    const i = indexAt(event);
    if (i == null) {
      setActive(null);
      hide();
      return;
    }
    showAt(i);
  }

  function handleLeave() {
    setActive(null);
    hide();
  }

  return (
    <>
      <svg ref={svgRef} className="cc-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        <defs>{defs}</defs>
        {grid}
        {marks}
        {active != null ? (
          <g className="cc-cross">
            <line
              x1={round(x(active))}
              x2={round(x(active))}
              y1={padT}
              y2={padT + plotH}
              stroke="var(--fg-2)"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            {series.map((s, si) => {
              const v = s.values[active];
              if (!isNum(v)) return null;
              return (
                <circle
                  key={si}
                  r="4"
                  cx={round(x(active))}
                  cy={round(y(v))}
                  fill={s.color || "var(--chart-up)"}
                  stroke="#fff"
                  strokeWidth="2"
                />
              );
            })}
          </g>
        ) : null}
        <rect
          x={padL}
          y={padT}
          width={plotW}
          height={plotH}
          fill="transparent"
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={handleLeave}
        />
      </svg>
      <ChartTip tip={tip} />
    </>
  );
}
