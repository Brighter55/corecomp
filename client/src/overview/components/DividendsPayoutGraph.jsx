import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import BarChart from "../../design/charts/BarChart.jsx";
import { filterReports, getPercentChange, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            A dividend payout is the distribution of a portion of a company's earnings to its shareholders. Companies use dividends to reward investors, typically in cash, on a quarterly basis, though some pay monthly or annually. The amount received by a shareholder depends on the number of shares owned and the dividend declared per share.
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                A steady or increasing DPS suggests a company is generating strong profits and has the cash flow to distribute to its shareholders.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                A lower DPS might mean the company is prioritizing reinvesting its earnings back into the business to fuel future growth
            </p>
        </div>
        <p className="text-sm text-[var(--text-main)]">
            A history of consistent or growing DPS can indicate a reliable income source.
        </p>
        <p className="text-sm text-[var(--text-main)]">
            A significant reduction or elimination of dividends can be a warning sign to financial hardship, declining profits, or a change in management's priorities.
        </p>
    </div>
)

function isUsable(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === "string" && (value.trim().toLowerCase() === "none" || value.trim() === "")) return false;
  return Number.isFinite(Number(value));
}

function DividendsPayoutGraph({ statement, period }) {
  const [timeRange, setTimeRange] = useState("all");

  const reports = useMemo(() => {
    if (!statement) return [];
    if (Array.isArray(statement) && statement.length === 0) return [];
    return filterReports(statement.data ?? [], timeRange, "ex_dividend_date");
  }, [statement, timeRange]);

  const percentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "amount")),
    [reports]
  );

  // Keep only rows with a usable dividend amount so non-payers render nothing
  // instead of a hollow chart.
  const chartData = useMemo(() => reports.filter((report) => isUsable(report.amount)), [reports]);

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (chartData.length === 0) return null;

  const money = (value) => `$${Number(value).toFixed(2)}`;

  return (
    <ReportChartCard
      title="Dividend Payouts"
      explanation={explanation}
      deltas={[{ value: percentChange }]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
    >
      <BarChart
        label="Dividend Payouts chart"
        categories={chartData.map((report) => ({
          label: String(report.ex_dividend_date ?? ""),
          values: { amount: Number(report.amount) },
        }))}
        series={[{ key: "amount", label: "Dividend", color: "var(--chart-up)" }]}
        format={money}
        axisFormat={(value) => `$${value}`}
        xFormat={(label) => formatAxisDate(label)}
        tipTitle={(category) => category.label}
        width={560}
        height={200}
      />
    </ReportChartCard>
  );
}

export default DividendsPayoutGraph;
