import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import BarChart from "../../design/charts/BarChart.jsx";
import { filterReports, getPercentChange, formatToUnits, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            Cash and Cash Equivalents At Carrying Value is liquid assets (things a company can easily convert to cash, such as cash on hand, bank accounts, marketable securities like stocks and bonds, and accounts receivable) the company owns.
        </p>
        <p className="text-sm text-[var(--text-main)]">
            Debt is money borrowed and owed to others, typically with interest
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Calculation</p>
        <p className="text-sm font-mono text-[var(--text-main)]">
            Cash = Cash + Current bank accounts + Short-Term, Liquid Securities
        </p>
        <p className="text-sm font-mono text-[var(--text-main)]">
            Debt = Short Term Debt + Long Term Debt
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                Cash Uptrend is when a company is generating more cash than it is spending (positive cash flow) or raising funds through new investments/financing. This is usually a strong positive sign, indicating stability and resources for future growth.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                Cash Downtrend is when a company is burning through its cash reserves faster than it is generating new cash (negative cash flow). This is often a warning sign of operational or liquidity issues, though it could also be a temporary result of a large strategic investment.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                Debt Uptrend is wheb a company is taking on more debt. This can be a strategic positive if the money is used to fund profitable expansions, but it becomes a negative if the company cannot manage the increased interest payments or faces difficulty repaying the principal.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                Debt Downtrend is when a company is paying down its existing debt. This is generally a very positive sign, as it reduces financial risk, lowers interest expenses, and improves long-term financial stability.
            </p>
        </div>
    </div>
)

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function CashVsDebtGraph({ statement, period }) {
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

  const cashPercentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "cashAndCashEquivalentsAtCarryingValue")),
    [reports]
  );
  const debtPercentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "shortLongTermDebtTotal")),
    [reports]
  );

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (!reports.length) return null;

  const categories = reports.map((report) => ({
    label: String(report.fiscalDateEnding ?? ""),
    values: {
      cashAndCashEquivalentsAtCarryingValue: toNumber(report.cashAndCashEquivalentsAtCarryingValue),
      shortLongTermDebtTotal: toNumber(report.shortLongTermDebtTotal),
    },
  }));

  return (
    <ReportChartCard
      title="Cash V Debt"
      explanation={explanation}
      deltas={[
        { value: cashPercentChange, name: "Cash" },
        { value: debtPercentChange, name: "Debt" },
      ]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
    >
      <BarChart
        label="Cash V Debt chart"
        categories={categories}
        series={[
          { key: "cashAndCashEquivalentsAtCarryingValue", label: "Cash", color: "var(--chart-up)" },
          { key: "shortLongTermDebtTotal", label: "Debt", color: "var(--chart-down)" },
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

export default CashVsDebtGraph;
