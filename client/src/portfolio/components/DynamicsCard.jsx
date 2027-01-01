import BarChart from "../../design/charts/BarChart.jsx";
import { formatPctLabel } from "../analysisView.js";
import { INFO } from "../infoCopy.js";
import { CardFoot, CardMenu, InfoNote, Legend, RangeTabs } from "./Common.jsx";

export default function DynamicsCard({
  months,
  range,
  ranges,
  onRange,
  benchmarkLabel,
  compare,
  onDetails,
  onCsv,
}) {
  const categories = months.map((month) => ({
    label: month.label,
    values: { pct: month.pct, benchmarkPct: month.benchmarkPct },
  }));
  const series = compare
    ? [
        { key: "pct", label: "Portfolio", color: "var(--chart-up)" },
        { key: "benchmarkPct", label: benchmarkLabel, color: "var(--chart-benchmark)" },
      ]
    : [{ key: "pct", label: "Portfolio", color: "var(--chart-up)" }];

  return (
    <article className="pf-card" id="returns-dynamics" data-card="dyn" aria-labelledby="dyn-title">
      <div className="pf-card-head">
        <div className="pf-card-title-row">
          <h2 className="pf-card-title" id="dyn-title">Dynamics of portfolio returns</h2>
          <InfoNote label="monthly return dynamics" text={INFO.dyn} />
        </div>
        <CardMenu label="More monthly returns options" onDetails={onDetails} onCsv={onCsv} />
      </div>

      <div className="pf-controls">
        <RangeTabs
          options={ranges}
          value={range}
          onChange={onRange}
          label="Monthly returns period"
        />
        <span className="pf-bench">Monthly · adjusted for deposits</span>
      </div>

      <div className="pf-chart-wrap">
        <BarChart
          label="Monthly portfolio returns"
          categories={categories}
          series={series}
          colorByValue={!compare}
          valueLabels
          axisFormat={(value) => `${Math.round(value)}%`}
          labelFormat={(value) => formatPctLabel(value)}
          tipFormat={(value) => formatPctLabel(value)}
          xFormat={(label) => label}
          width={900}
          height={230}
          padL={58}
          padR={20}
          padT={24}
          padB={30}
          maxXLabels={12}
          empty="Record a transaction to see monthly returns."
        />
      </div>

      <Legend
        items={[
          { label: "Portfolio", color: "var(--accent)" },
          compare ? { label: benchmarkLabel, color: "var(--chart-benchmark)" } : null,
        ]}
      />

      <CardFoot onDetails={onDetails} note="Monthly return = change in profit ÷ invested at month end" />
    </article>
  );
}
