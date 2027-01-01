import { useState } from "react";
import LineChart from "../../design/charts/LineChart.jsx";
import {
  benchmarkProfitOf,
  formatAxisMoney,
  formatAxisMonth,
  formatFullDate,
  formatRangeDate,
  formatShortDay,
  profitOf,
} from "../analysisView.js";
import { useMoneyFormatters } from "../StealthContext.jsx";
import { INFO, TUTORIAL } from "../infoCopy.js";
import {
  CardFoot,
  CardMenu,
  InfoNote,
  Legend,
  RangeTabs,
  TutorialButton,
  TutorialCallout,
} from "./Common.jsx";

const RANGES = [
  { value: "7d", label: "7d" },
  { value: "1m", label: "1m" },
  { value: "3m", label: "3m" },
  { value: "6m", label: "6m" },
  { value: "ytd", label: "YTD" },
  { value: "1y", label: "1y" },
  { value: "5y", label: "5y" },
  { value: "all", label: "all" },
];

export default function PerformanceCard({
  points,
  range,
  onRange,
  costBasis,
  benchmarkLabel,
  compare,
  onCompare,
  onDetails,
  onCsv,
  onSelectBenchmark,
}) {
  const { formatMoney, signedMoney } = useMoneyFormatters();
  const [tutorial, setTutorial] = useState(false);
  const first = points[0];
  const last = points[points.length - 1];
  const profit = last ? profitOf(last) : 0;
  const change = first && last ? profit - profitOf(first) : 0;
  const changePct = costBasis ? (change / costBasis) * 100 : null;
  const pctText = first
    ? changePct === null
      ? " (—)"
      : ` (${changePct >= 0 ? "▲" : "▼"} ${Math.abs(changePct).toFixed(2)}%)`
    : "";
  const span = first && last
    ? `${formatRangeDate(first.date)} – ${formatRangeDate(last.date)}`
    : "";
  const short = points.length <= 23;

  const series = [
    {
      label: "Portfolio",
      color: "var(--accent)",
      area: true,
      values: points.map((point) => profitOf(point)),
    },
  ];
  if (compare) {
    series.push({
      label: benchmarkLabel,
      color: "var(--chart-benchmark)",
      values: points.map((point) => benchmarkProfitOf(point)),
    });
  }

  return (
    <article className="pf-card" id="portfolio-performance" data-card="perf" aria-labelledby="perf-title">
      <div className="pf-card-head">
        <div className="pf-card-title-row">
          <h2 className="pf-card-title" id="perf-title">Portfolio performance</h2>
          <InfoNote label="portfolio performance" text={INFO.perf} />
        </div>
        <CardMenu label="More portfolio performance options" onDetails={onDetails} onCsv={onCsv} />
      </div>

      <div className="pf-controls">
        <div className="pf-bench">
          <span>Benchmarks:</span>
          <span className="chip">
            {benchmarkLabel}
            <button
              type="button"
              onClick={onSelectBenchmark}
              aria-label={`Change the ${benchmarkLabel} benchmark`}
            >
              &times;
            </button>
          </span>
          <button type="button" className="pf-tutorial" onClick={onSelectBenchmark}>
            Select
          </button>
          <button
            type="button"
            className="pf-tutorial"
            aria-pressed={compare}
            onClick={onCompare}
          >
            {compare ? "Hide compare" : "Compare"}
          </button>
        </div>
        <TutorialButton open={tutorial} onToggle={() => setTutorial((value) => !value)} />
      </div>

      {tutorial ? <TutorialCallout>{TUTORIAL.perf}</TutorialCallout> : null}

      <div className="pf-range-row">
        <RangeTabs
          options={RANGES}
          value={range}
          onChange={onRange}
          label="Portfolio performance period"
        />
        {first && last ? (
          <div className="pf-range-right">
            <span className="pf-range-stat">{span}</span>
            <span className={"pf-range-stat " + (change >= 0 ? "positive" : "negative")}>
              <i className="chart-dot" style={{ background: "var(--accent)" }} />
              {signedMoney(change)}
              {pctText}
            </span>
          </div>
        ) : null}
      </div>

      <div className="pf-chart-wrap">
        <LineChart
          label="Portfolio performance over time"
          labels={points.map((point) => point.date)}
          series={series}
          zeroLine
          xTicks={short ? 4 : 3}
          xFormat={(iso) => (short ? formatShortDay(iso) : formatAxisMonth(iso))}
          axisFormat={formatAxisMoney}
          tipFormat={(value) => formatMoney(value)}
          tipTitle={(index) => formatFullDate(points[index]?.date)}
          width={900}
          height={260}
          padL={58}
          padR={20}
          padT={18}
          padB={34}
          empty="No holdings yet — performance appears after your first buy."
        />
      </div>

      <Legend
        items={[
          { label: "Portfolio", color: "var(--accent)" },
          compare ? { label: benchmarkLabel, color: "var(--chart-benchmark)" } : null,
        ]}
      />

      <CardFoot onDetails={onDetails} />
    </article>
  );
}
