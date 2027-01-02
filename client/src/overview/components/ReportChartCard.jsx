import { useEffect, useState } from "react";
import { Maximize2, X } from "lucide-react";
import Explanation from "../../shared/Explanation.jsx";
import TickerBadge from "../../shared/TickerBadge.jsx";
import { IconButton } from "../../design/primitives.jsx";
import { cx } from "../../design/utils.js";
import { useStockHeader } from "../StockHeaderContext.jsx";

const TIME_RANGES = ["YTD", "1Y", "5Y", "10Y", "all"];

function formatDelta(value, name) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const up = value >= 0;
  return {
    up,
    text: `${name ? `${name} ` : ""}${up ? "\u2191 +" : "\u2193 -"}${Math.abs(value).toFixed(2)}%`,
  };
}

export function ReportChartSkeleton() {
  return (
    <article className="sym-chart-card sym-chart-card--skeleton" aria-hidden="true">
      <div className="sym-chart-skeleton-line" />
      <div className="sym-chart-skeleton-line sym-chart-skeleton-line--short" />
      <div className="sym-chart-skeleton-block" />
    </article>
  );
}

/**
 * One chart card in the symbol report: identity chip, title with explanation
 * popover, change badges, reporting frequency, per-chart time range, expand
 * toggle, and the chart itself.
 */
export default function ReportChartCard({
  title,
  explanation,
  deltas = [],
  frequency,
  timeRange,
  onTimeRangeChange,
  expandable = true,
  children,
}) {
  const { symbol } = useStockHeader();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setExpanded(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  const symbolText = (symbol || "").toUpperCase();
  const badges = deltas.map((entry) => formatDelta(entry.value, entry.name)).filter(Boolean);

  return (
    <article className={cx("sym-chart-card", expanded && "is-expanded")}>
      <div className="sym-chart-head">
        <div className="sym-chart-id">
          <TickerBadge symbol={symbolText} size={30} />
          <div className="sym-chart-title">
            <div className="sym-chart-name-row">
              <h3 className="sym-chart-name">{title}</h3>
              {explanation ? <Explanation explanation={explanation} /> : null}
            </div>
          </div>
        </div>

        <div className="sym-chart-tools">
          <div className="sym-chart-badges">
            {badges.map((badge, index) => (
              <span key={index} className={cx("sym-chart-delta", badge.up ? "is-up" : "is-down")}>
                {badge.text}
              </span>
            ))}
            {frequency ? <span className="sym-chart-freq">{frequency}</span> : null}
          </div>
          {onTimeRangeChange ? (
            <select
              className="select sym-range"
              aria-label={`${title} time range`}
              value={timeRange}
              onChange={(event) => onTimeRangeChange(event.target.value)}
            >
              {TIME_RANGES.map((range) => (
                <option key={range} value={range}>
                  {range === "all" ? "All" : range}
                </option>
              ))}
            </select>
          ) : null}
          {expandable ? (
            <IconButton
              label={expanded ? "Close graph" : `Expand ${title}`}
              className="sym-chart-expand"
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? <X className="od-icon" aria-hidden="true" /> : <Maximize2 className="od-icon" aria-hidden="true" />}
            </IconButton>
          ) : null}
        </div>
      </div>

      <div
        className={cx("sym-chart-slot", !expandable && "is-static")}
        onClick={expandable && !expanded ? () => setExpanded(true) : undefined}
      >
        {children}
      </div>
    </article>
  );
}
