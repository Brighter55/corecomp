import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import LineChart from "../../design/charts/LineChart.jsx";
import { filterReports, getPercentChange, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            Adjusted monthly pricing represents a company's stock price after accounting for corporate actions like stock splits and dividends, making historical prices comparable to current prices.
        </p>

        <p className="text-sm font-bold text-[var(--text-main)]">Example</p>
        <p className="text-sm text-[var(--text-main)]">
            Dividends: When a company pays a cash dividend, the stock price
            typically drops by the dividend amount on the ex-dividend date.
            The adjusted price accounts for this by subtracting the dividend
            amount from the closing prices on and before the ex-dividend date,
            making the pre-dividend prices comparable to the post-dividend prices.
        </p>
        <p className="text-sm text-[var(--text-main)]">
            Stock Splits: If a company has a 2-for-1 stock split, the share price immediately halves.
            To prevent a misleading vertical drop on the chart, all historical prices before the
            split date are divided by two when calculating the adjusted price.
        </p>

        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                An upward trend in the adjusted price means the stock's value has genuinely increased.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                A downward trend in the adjusted price suggests the stock's value has decreased.
            </p>
        </div>
    </div>
)

function PricingGraph({ statement, expandable = true }) {
  const [timeRange, setTimeRange] = useState("all");

  const reports = useMemo(() => {
    if (!statement) return [];
    if (Array.isArray(statement) && statement.length === 0) return [];
    return filterReports(statement, timeRange, "date");
  }, [statement, timeRange]);

  const percentChange = useMemo(
    () => (reports.length === 0 ? NaN : getPercentChange(reports, "adjustedClose")),
    [reports]
  );

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;

  return (
    <ReportChartCard
      title="Adjusted Monthly Pricing"
      explanation={explanation}
      deltas={[{ value: percentChange }]}
      frequency="Monthly"
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
      expandable={expandable}
    >
      <LineChart
        label="Adjusted Monthly Pricing chart"
        labels={reports.map((report) => String(report.date ?? ""))}
        series={[
          {
            label: "Adjusted close",
            color: "var(--chart-up)",
            area: true,
            values: reports.map((report) => {
              const value = Number(report.adjustedClose);
              return Number.isFinite(value) ? value : NaN;
            }),
          },
        ]}
        format={(value) => `$${Number(value).toFixed(2)}`}
        xFormat={(label) => formatAxisDate(label)}
        width={560}
        height={210}
      />
    </ReportChartCard>
  );
}

export default PricingGraph;
