import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import BarChart from "../../design/charts/BarChart.jsx";
import { filterReports, getPercentChange, formatToUnits, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
	<div className="space-y-3">
		<p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
		<p className="text-sm text-[var(--text-main)]">
			Total assets represent everything a company owns, which has future economic value. This includes cash, inventory, property, equipment, and intangible assets like patents.
		</p>
		<p className="text-sm font-bold text-[var(--text-main)]">Calculation</p>
		<p className="text-sm font-mono text-[var(--text-main)]">
			Total Assets = Total Liabilities + Total Shareholder Equity
		</p>
		<p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
		<div className="flex items-start gap-2">
			<TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
			<p className="text-sm text-[var(--text-main)]">
				A rising total assets trend can indicate expansion, more productive resources, and stronger long-term operating capacity.
			</p>
		</div>
		<div className="flex items-start gap-2">
			<TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
			<p className="text-sm text-[var(--text-main)]">
				A declining total assets trend can signal shrinking operations, disposals, or financial stress, depending on the business context.
			</p>
		</div>
	</div>
);

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function TotalAssets({ statement, period, expandable = true }) {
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

  const percentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "totalAssets")),
    [reports]
  );

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (!reports.length) return null;

  const categories = reports.map((report) => {
    const equity = toNumber(report.totalShareholderEquity);
    const liabilities = toNumber(report.totalLiabilities);
    return {
      label: String(report.fiscalDateEnding ?? ""),
      values: { totalShareholderEquity: equity, totalLiabilities: liabilities },
      total: equity + liabilities,
    };
  });

  return (
    <ReportChartCard
      title="Total Assets"
      explanation={explanation}
      deltas={[{ value: percentChange }]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
      expandable={expandable}
    >
      <BarChart
        label="Total Assets chart"
        categories={categories}
        series={[
          { key: "totalShareholderEquity", label: "Total Shareholder Equity", color: "var(--chart-up)" },
          { key: "totalLiabilities", label: "Total Liabilities", color: "var(--chart-down)" },
        ]}
        stacked
        format={formatToUnits}
        axisFormat={formatToUnits}
        xFormat={(label) => formatAxisDate(label, period)}
        tipTitle={(category) => `${category.label} (Total Assets: ${formatToUnits(category.total)})`}
        width={560}
        height={200}
      />
    </ReportChartCard>
  );
}

export default TotalAssets;
