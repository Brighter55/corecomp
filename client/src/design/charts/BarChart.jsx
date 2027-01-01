import { useRef, useState } from "react";
import ChartTip from "./ChartTip.jsx";
import { niceTicks, round } from "./chartUtils.js";
import { useChartTip } from "./useChartTip.js";

export default function BarChart({
  categories = [],
  series: rawSeries,
  color,
  stacked = false,
  colorByValue = false,
  valueLabels = false,
  labelFormat,
  xFormat,
  tipFormat,
  tipTitle,
  valueLabel,
  format,
  axisFormat,
  yMin: yMinProp,
  yMax: yMaxProp,
  ticks: ticksProp,
  yTicks = 4,
  axisLine = false,
  dashedGrid = false,
  zeroLine = false,
  groupWidth: groupWidthProp,
  barWidth: barWidthProp,
  bandFill = 0.6,
  width = 560,
  height = 190,
  padL = 54,
  padR = 14,
  padT: padTProp,
  padB = 30,
  label = "Bar chart",
  empty = "No chart data yet.",
  tip: showTipFlag = true,
  onSelect,
  maxXLabels = 8,
}) {
  const svgRef = useRef(null);
  const [active, setActive] = useState(null);
  const { show, hide, tip } = useChartTip();

  if (!categories.length) return <div className="chart-empty">{empty}</div>;

  const series = rawSeries && rawSeries.length ? rawSeries : [{ key: "v", label: "", color: color || "var(--chart-up)" }];
  const val = (c, key) => {
    const v = Number(c.values ? c.values[key] : 0);
    return Number.isFinite(v) ? v : 0;
  };

  const padT = padTProp != null ? padTProp : (valueLabels ? 24 : 18);
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  let lo = Infinity;
  let hi = -Infinity;
  categories.forEach((c) => {
    if (stacked) {
      let pos = 0;
      let neg = 0;
      series.forEach((s) => {
        const v = val(c, s.key);
        if (v >= 0) pos += v;
        else neg += v;
      });
      hi = Math.max(hi, pos);
      lo = Math.min(lo, neg);
    } else {
      series.forEach((s) => {
        const v = val(c, s.key);
        hi = Math.max(hi, v);
        lo = Math.min(lo, v);
      });
    }
  });
  if (!Number.isFinite(lo)) {
    lo = 0;
    hi = 1;
  }
  let yMin = yMinProp != null ? yMinProp : Math.min(lo, 0);
  let yMax = yMaxProp != null ? yMaxProp : Math.max(hi, 0);
  if (yMin === yMax) yMax = yMin + 1;
  let tickList = ticksProp;
  if (!tickList) {
    const scale = niceTicks(yMin, yMax, yTicks);
    tickList = scale.ticks;
    yMin = Math.min(yMin, scale.min);
    yMax = Math.max(yMax, scale.max);
  }

  const axisFmt = axisFormat || format || ((v) => String(round(v)));
  const labelFmt = labelFormat || axisFmt;
  const tipFmt = tipFormat || format || axisFmt;
  const band = plotW / categories.length;
  const gap = series.length > 1 ? 2 : 0;
  const groupW = groupWidthProp || Math.min(54, band * bandFill);
  const barW = barWidthProp || groupW / series.length;
  const y = (v) => padT + ((yMax - v) / (yMax - yMin)) * plotH;
  const xCenter = (ci) => padL + (ci + 0.5) * band;

  const grid = [];
  tickList.forEach((t) => {
    if (t < yMin - 1e-9 || t > yMax + 1e-9) return;
    const yy = y(t);
    const isZero = Math.abs(t) < 1e-9;
    const emphasiseZero = isZero && zeroLine;
    grid.push(
      <line
        key={`grid-${t}`}
        className="cc-grid"
        x1={padL}
        x2={width - padR}
        y1={round(yy)}
        y2={round(yy)}
        strokeDasharray={dashedGrid || emphasiseZero ? "3 4" : undefined}
        stroke={emphasiseZero ? "var(--fg-2)" : undefined}
        strokeOpacity={emphasiseZero ? 0.7 : undefined}
      />,
    );
    grid.push(
      <text
        key={`ylabel-${t}`}
        className={`cc-axis-label${emphasiseZero ? " cc-axis-label--zero" : ""}`}
        x={padL - 8}
        y={round(yy)}
        dy="0.34em"
        textAnchor="end"
      >
        {axisFmt(t)}
      </text>,
    );
  });
  if (axisLine) {
    grid.push(
      <line
        key="axis-line"
        x1={padL}
        x2={width - padR}
        y1={round(y(yMin))}
        y2={round(y(yMin))}
        stroke="var(--border)"
        strokeWidth="1.5"
      />,
    );
  }

  const bars = [];
  const valueTexts = [];
  const xLabels = [];
  const hits = [];

  categories.forEach((c, ci) => {
    const cx = xCenter(ci);
    let topV = 0;
    let botV = 0;
    let topY = padT + plotH;

    if (stacked) {
      let posAcc = 0;
      let negAcc = 0;
      series.forEach((s, si) => {
        const v = val(c, s.key);
        if (!v) return;
        let y0;
        let y1;
        if (v > 0) {
          y0 = y(posAcc);
          posAcc += v;
          y1 = y(posAcc);
        } else {
          y0 = y(negAcc);
          negAcc += v;
          y1 = y(negAcc);
        }
        const yy = Math.min(y0, y1);
        const hh = Math.max(1, Math.abs(y1 - y0));
        bars.push({
          key: `${ci}-${si}`,
          ci,
          x: round(cx - barW / 2),
          y: round(yy),
          w: round(barW),
          h: round(hh),
          fill: c.color || s.color || "var(--chart-up)",
        });
      });
      topV = posAcc;
      botV = negAcc;
      topY = y(posAcc);
    } else {
      const totalW = barW * series.length + gap * (series.length - 1);
      series.forEach((s, si) => {
        const v = val(c, s.key);
        const bx = cx - totalW / 2 + si * (barW + gap);
        const yTop = y(Math.max(v, 0));
        const yBot = y(Math.min(v, 0));
        const hh = Math.max(v === 0 ? 0 : 1.5, yBot - yTop);
        let fill = c.color || s.color || "var(--chart-up)";
        if (colorByValue && !c.color) fill = v < 0 ? "var(--chart-down)" : "var(--chart-up)";
        // A zero value still draws a 1px mark on the baseline so a flat row is
        // visible in the band its tooltip and value label occupy.
        bars.push({
          key: `${ci}-${si}`,
          ci,
          x: round(bx),
          y: round(v === 0 ? yTop - 0.5 : yTop),
          w: round(barW),
          h: round(v === 0 ? 1 : hh),
          rx: Math.min(3, barW / 2),
          fill,
        });
        if (v > 0) topY = Math.min(topY, yTop);
        topV = Math.max(topV, v);
        botV = Math.min(botV, v);
      });
    }

    if (valueLabels) {
      const lv = stacked
        ? (Math.abs(topV) >= Math.abs(botV) ? topV : botV)
        : series.length === 1
          ? val(c, series[0].key)
          : (Math.abs(topV) >= Math.abs(botV) ? topV : botV);
      const ly = lv < 0 ? y(lv) + 13 : y(lv) - 6;
      valueTexts.push(
        <text key={`value-${ci}`} className="cc-value-label" x={round(cx)} y={round(ly)} textAnchor="middle">
          {labelFmt(lv, c)}
        </text>,
      );
    }

    // Long histories (20+ fiscal years) would overlap every label; show evenly
    // spaced ones instead. Short series (<= maxXLabels) keep every label.
    const labelStep = Math.max(1, Math.ceil(categories.length / maxXLabels));
    if (ci % labelStep === 0) {
      xLabels.push(
        <text key={`xlabel-${ci}`} className="cc-axis-label" x={round(cx)} y={height - 8} textAnchor="middle">
          {xFormat ? xFormat(c.label, c) : c.label}
        </text>,
      );
    }

    const ariaRows = stacked
      ? []
      : series.map((s) => ({ label: s.label || c.label, value: (s.tipFormat || tipFmt)(val(c, s.key)) }));
    const aria = `${c.label}: ${ariaRows.map((r) => `${r.label} ${r.value}`).join(", ")}`;
    hits.push({ ci, cx, topY: padT + plotH, aria });
  });

  function activate(ci) {
    setActive(ci);
    if (!showTipFlag) return;
    const svg = svgRef.current;
    if (!svg) return;
    const c = categories[ci];
    const rows = [];
    if (stacked || series.length === 1) {
      let v = stacked ? (Number(c.total) || 0) : val(c, series[0].key);
      if (stacked && c.total == null) {
        v = 0;
        series.forEach((s) => { v += val(c, s.key); });
      }
      rows.push({
        label: series.length === 1 ? (series[0].label || c.label) : (valueLabel || "Total"),
        value: tipFmt(v),
        color: series.length === 1 ? (c.color || series[0].color) : null,
      });
      if (series.length > 1) {
        series.forEach((s) => rows.push({ label: s.label, value: tipFmt(val(c, s.key)), color: s.color }));
      }
    } else {
      series.forEach((s) => rows.push({ label: s.label || c.label, value: tipFmt(val(c, s.key)), color: s.color }));
    }
    const info = hits[ci];
    const rect = svg.getBoundingClientRect();
    const px = rect.left + (info.cx / width) * rect.width;
    const py = rect.top + (info.topY / height) * rect.height;
    show(tipTitle ? tipTitle(c) : c.label, rows, px, py - 8);
  }

  function clear() {
    setActive(null);
    hide();
  }

  return (
    <>
      <svg ref={svgRef} className="cc-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        {grid}
        {bars.map((b) => (
          <rect
            key={b.key}
            className={`cc-bar${active != null && active !== b.ci ? " is-dim" : ""}`}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={b.rx ?? 2}
            fill={b.fill}
          />
        ))}
        {valueTexts}
        {xLabels}
        {hits.map((h) => (
          <rect
            key={`hit-${h.ci}`}
            className="cc-hit"
            x={round(h.cx - band / 2)}
            y={padT}
            width={round(band)}
            height={plotH}
            tabIndex={0}
            role={onSelect ? "button" : undefined}
            aria-label={h.aria}
            onPointerEnter={() => activate(h.ci)}
            onPointerMove={() => {
              if (showTipFlag) activate(h.ci);
            }}
            onPointerLeave={clear}
            onFocus={() => activate(h.ci)}
            onBlur={clear}
            onClick={() => {
              if (onSelect) onSelect(h.ci, categories[h.ci]);
            }}
            onKeyDown={(event) => {
              if (onSelect && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                onSelect(h.ci, categories[h.ci]);
              }
            }}
          />
        ))}
      </svg>
      <ChartTip tip={tip} />
    </>
  );
}
