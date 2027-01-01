import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import LineChart from "../../design/charts/LineChart.jsx";
import { filterReports, getPercentChange, formatToUnits, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            Retained earnings are the cumulative net profits a company keeps and reinvests rather than distributing to shareholders as dividends.
        </p>
        <p className="text-sm text-[var(--text-main)]">
            Paid-in Capital is the total amount of cash or assets a company receives from investors in exchange for stock
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Calculation</p>
        <p className="text-sm font-mono text-[var(--text-main)]">
            Ending Retained Earnings = Beginning Retained Earnings + Net Income/Loss - Dividends
        </p>
        <p className="text-sm font-mono text-[var(--text-main)]">
            Paid-in Capital = Common Stock + Additional Paid-In Capital (APIC)
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                Rising Retained Earnings: Indicates profitability and potential for reinvestment or future dividends, signifying a mature or growing company.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                Negative/Falling Retained Earnings: Signals accumulated net losses or high dividend payouts exceeding earnings, often showing a startup phase or financial distress.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                Rising Paid-in Capital (Step-ups): Usually represents new stock offerings or investment rounds. High, steady paid-in capital alongside low retained earnings suggests a startup or capital-intensive business.
            </p>
        </div>
        <p className="text-sm text-[var(--text-main)]">
            Widening Gap (Earnings &gt; Paid-in): Suggests the company is self-sustaining and creating value internally, rather than relying on external investors.
        </p>
    </div>
);

function toSeriesValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

function REarningsVsCStock({ statement, period }) {
  const [timeRange, setTimeRange] = useState("all");

  const reports = useMemo(() => {
    if (!statement) return [];
    if (Array.isArray(statement) && statement.length === 0) return [];
    return filterReports(
      statement[period === "annually" ? "annualReports" : "quarterlyReports"] ?? [],
      timeRange,
      "fiscalDateEnding"
    );
  }, [statement, timeRange, period]);

  const retainedEarningsPercentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "retainedEarnings")),
    [reports]
  );
  const commonStockPercentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "commonStock")),
    [reports]
  );

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (!reports.length) return null;

  return (
    <ReportChartCard
      title="Retained Earnings vs Paid-in Capital"
      explanation={explanation}
      deltas={[
        { value: retainedEarningsPercentChange, name: "Retained" },
        { value: commonStockPercentChange, name: "Paid-in" },
      ]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
    >
      <LineChart
        label="Retained Earnings vs Paid-in Capital chart"
        labels={reports.map((report) => String(report.fiscalDateEnding ?? ""))}
        series={[
          {
            label: "Retained Earnings",
            color: "var(--chart-up)",
            values: reports.map((report) => toSeriesValue(report.retainedEarnings)),
          },
          {
            label: "Paid-in Capital",
            color: "var(--chart-down)",
            values: reports.map((report) => toSeriesValue(report.commonStock)),
          },
        ]}
        format={formatToUnits}
        xFormat={(label) => formatAxisDate(label, period)}
        width={560}
        height={210}
      />
    </ReportChartCard>
  );
}

export default REarningsVsCStock;
