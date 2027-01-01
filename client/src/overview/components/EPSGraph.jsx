import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import LineChart from "../../design/charts/LineChart.jsx";
import { filterReports, getPercentChange, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            A measure of a company's profitability, showing how much profit is generated for each share of stock
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Calculation</p>
        <p className="text-sm font-mono text-[var(--text-main)]">
            EPS = Net Income / # of outstanding shares
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                Upward trend in EPS generally signifies growing profitability, which can lead to a higher stock price and increased investor confidence.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                Downward trend in EPS signals declining profits, which often leads to a lower stock price and may indicate financial challenges.
            </p>
        </div>
    </div>
)

function isUsable(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string" && (value.trim().toLowerCase() === "none" || value.trim() === "")) return false;
  return Number.isFinite(Number(value));
}

function EPSGraph({ statement, period }) {
  const [timeRange, setTimeRange] = useState("all");

  const reports = useMemo(() => {
    if (!statement) return [];
    if (Array.isArray(statement) && statement.length === 0) return [];
    return filterReports(
      statement[period === "annually" ? "annualEarnings" : "quarterlyEarnings"] ?? [],
      timeRange,
      "fiscalDateEnding"
    );
  }, [statement, timeRange, period]);

  const percentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "reportedEPS")),
    [reports]
  );

  const chartData = useMemo(() => reports.filter((report) => isUsable(report.reportedEPS)), [reports]);

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (chartData.length === 0) return null;

  return (
    <ReportChartCard
      title="Earning per Share"
      explanation={explanation}
      deltas={[{ value: percentChange }]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
    >
      {/* Reported EPS is a scatter of period-end values: dots, no connecting line. */}
      <LineChart
        label="Earning per Share chart"
        labels={chartData.map((report) => String(report.fiscalDateEnding ?? ""))}
        series={[
          {
            label: "Reported EPS",
            color: "var(--chart-up)",
            values: chartData.map((report) => Number(report.reportedEPS)),
          },
        ]}
        showLine={false}
        pointRadius={4.5}
        xFormat={(label) => formatAxisDate(label, period)}
        format={(value) => `$${Number(value).toFixed(2)}`}
        width={560}
        height={210}
      />
    </ReportChartCard>
  );
}

export default EPSGraph;
