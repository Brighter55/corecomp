import { useState } from "react";
import LineChart from "../../design/charts/LineChart.jsx";
import {
  formatAxisMoney,
  formatAxisMonth,
  formatFullDate,
  formatRangeDate,
  formatShortDay,
} from "../analysisView.js";
import { useMoneyFormatters } from "../StealthContext.jsx";
import { INFO, TUTORIAL } from "../infoCopy.js";
import {
  CardFoot,
  CardMenu,
  Icon,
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

export default function ValueCard({
  points,
  range,
  onRange,
  onCustom,
  benchmarkLabel,
  insight,
  onDetails,
  onCsv,
  onSelectBenchmark,
}) {
  const { formatMoney, signedMoney } = useMoneyFormatters();
  const [tutorial, setTutorial] = useState(false);
  const first = points[0];
  const last = points[points.length - 1];
  const delta = first && last ? last.value - first.value : 0;
  const benchmarkDelta = first && last ? last.benchmarkValue - first.benchmarkValue : 0;
  const span = first && last
    ? `${formatRangeDate(first.date)} – ${formatRangeDate(last.date)}`
    : "";
  const short = points.length <= 23;

  return (
    <article className="pf-card" id="portfolio-value" data-card="value" aria-labelledby="value-title">
      <div className="pf-card-head">
        <div className="pf-card-title-row">
          <h2 className="pf-card-title" id="value-title">Portfolio value</h2>
          <InfoNote label="portfolio value" text={INFO.value} />
        </div>
        <CardMenu label="More portfolio value options" onDetails={onDetails} onCsv={onCsv} />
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
        </div>
        <TutorialButton open={tutorial} onToggle={() => setTutorial((value) => !value)} />
      </div>

      {insight && insight !== "Add a transaction to start tracking this portfolio." ? (
        <div className="pf-callout">
          <Icon name="trend" />
          <span>{insight}</span>
        </div>
      ) : null}
      {tutorial ? <TutorialCallout>{TUTORIAL.value}</TutorialCallout> : null}

      <div className="pf-range-row">
        <RangeTabs
          options={RANGES}
          value={range}
          onChange={onRange}
          label="Portfolio value period"
          customValue="custom"
          onCustom={onCustom}
        />
        {first && last ? (
          <div className="pf-range-right">
            <span className="pf-range-stat">{span}</span>
            <span className={"pf-range-stat " + (delta >= 0 ? "positive" : "negative")}>
              <i className="chart-dot" style={{ background: "var(--accent)" }} />
              {signedMoney(delta)}
            </span>
            <span className={"pf-range-stat " + (benchmarkDelta >= 0 ? "positive" : "negative")}>
              <i className="chart-dot" style={{ background: "var(--chart-benchmark)" }} />
              {signedMoney(benchmarkDelta)}
            </span>
          </div>
        ) : null}
      </div>

      <div className="pf-chart-wrap">
        <LineChart
          label={`Portfolio value compared with ${benchmarkLabel} and invested cash`}
          labels={points.map((point) => point.date)}
          series={[
            {
              label: "Portfolio",
              color: "var(--accent)",
              area: true,
              values: points.map((point) => point.value),
            },
            {
              label: benchmarkLabel,
              color: "var(--chart-benchmark)",
              values: points.map((point) => point.benchmarkValue),
            },
            {
              label: "Invested",
              color: "var(--chart-invested)",
              values: points.map((point) => point.invested),
              dash: true,
            },
          ]}
          xTicks={short ? 4 : 3}
          xFormat={(iso) => (short ? formatShortDay(iso) : formatAxisMonth(iso))}
          axisFormat={formatAxisMoney}
          tipFormat={(value) => formatMoney(value)}
          tipTitle={(index) => formatFullDate(points[index]?.date)}
          width={900}
          height={270}
          padL={58}
          padR={20}
          padT={18}
          padB={34}
          empty="No holdings yet — record a buy to start tracking your portfolio value."
        />
      </div>

      <Legend
        items={[
          { label: "Portfolio", color: "var(--accent)" },
          { label: benchmarkLabel, color: "var(--chart-benchmark)" },
          { label: "Invested", color: "var(--chart-invested)", dash: true },
        ]}
      />

      <CardFoot
        onDetails={onDetails}
        note={last ? `As of ${formatFullDate(last.date)}` : ""}
      />
    </article>
  );
}
