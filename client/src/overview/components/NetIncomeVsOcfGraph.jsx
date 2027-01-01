import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import BarChart from "../../design/charts/BarChart.jsx";
import { filterReports, getPercentChange, formatToUnits, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            This grouped bar chart compares operating cash flow with net income for each period.
            It helps show whether accounting profit is supported by cash generated from core operations.
        </p>
    </div>
)

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function NetIncomeVsOcfGraph({ statement, period }) {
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

  const operatingCashflowPercentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "operatingCashflow")),
    [reports]
  );
  const netIncomePercentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "netIncome")),
    [reports]
  );

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (!reports.length) return null;

  const categories = reports.map((report) => ({
    label: String(report.fiscalDateEnding ?? ""),
    values: {
      operatingCashflow: toNumber(report.operatingCashflow),
      netIncome: toNumber(report.netIncome),
    },
  }));

  return (
    <ReportChartCard
      title="Net Income Vs OCF"
      explanation={explanation}
      deltas={[
        { value: operatingCashflowPercentChange, name: "OCF" },
        { value: netIncomePercentChange, name: "Net income" },
      ]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
    >
      <BarChart
        label="Net Income Vs OCF chart"
        categories={categories}
        series={[
          { key: "operatingCashflow", label: "Operating Cash Flow", color: "var(--chart-up)" },
          { key: "netIncome", label: "Net Income", color: "var(--chart-down)" },
        ]}
        format={formatToUnits}
        axisFormat={formatToUnits}
        xFormat={(label) => formatAxisDate(label, period)}
        tipTitle={(category) => category.label}
        width={560}
        height={200}
      />
    </ReportChartCard>
  );
}

export default NetIncomeVsOcfGraph;
