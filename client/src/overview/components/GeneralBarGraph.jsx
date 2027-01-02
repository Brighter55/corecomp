import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import BarChart from "../../design/charts/BarChart.jsx";
import { filterReports, getPercentChange, formatToUnits, formatAxisDate, hasAnyValue } from "../../helpers/GraphsHelper.js";

function resolveReports(statement, period, timeRange, xDataKey = "fiscalDateEnding") {
  if (!statement) return [];
  if (Array.isArray(statement)) return [];

  const sourceReports = statement[period === "annually" ? "annualReports" : "quarterlyReports"] ?? [];
  if (!sourceReports.length) return [];
  return filterReports(sourceReports, timeRange, xDataKey);
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

const identity = (value) => String(value);

/**
 * Single-series bar chart for a statement line item. Bars are coloured by sign
 * (positive green, negative red); the card shows the change across the visible
 * range, a per-chart time range and an explanation popover.
 */
export default function GeneralBarGraph({
  statement,
  period,
  title,
  dataKey,
  xDataKey = "fiscalDateEnding",
  barName,
  explanation,
  yTickFormatter,
  tooltipFormatter,
  expandable = true,
}) {
  const [timeRange, setTimeRange] = useState("all");

  const reports = useMemo(
    () => resolveReports(statement, period, timeRange, xDataKey),
    [statement, period, timeRange, xDataKey]
  );
  const axisFormat = yTickFormatter === null ? identity : (yTickFormatter ?? formatToUnits);
  const tipFormat = tooltipFormatter === null ? identity : (tooltipFormatter ?? formatToUnits);

  const percentChange = useMemo(() => {
    if (!reports.length) {
      return NaN;
    }
    return getPercentChange(reports, dataKey);
  }, [reports, dataKey]);

  const hasData = useMemo(() => hasAnyValue(reports, dataKey), [reports, dataKey]);

  if (statement === null) {
    return <ReportChartSkeleton />;
  }

  if (Array.isArray(statement) && statement.length === 0) {
    return null;
  }

  if (!hasData) {
    return null;
  }

  const categories = reports.map((report) => ({
    label: String(report[xDataKey] ?? ""),
    values: { v: toNumber(report[dataKey]) },
  }));

  return (
    <ReportChartCard
      title={title}
      explanation={explanation}
      deltas={[{ value: percentChange }]}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
      expandable={expandable}
    >
      <BarChart
        label={`${title} chart`}
        categories={categories}
        series={[{ key: "v", label: barName ?? title, color: "var(--chart-up)" }]}
        colorByValue
        zeroLine
        format={tipFormat}
        axisFormat={axisFormat}
        xFormat={(label) => formatAxisDate(label, period)}
        tipTitle={(category) => category.label}
        width={560}
        height={200}
      />
    </ReportChartCard>
  );
}
