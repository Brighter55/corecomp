import { TrendingUp, TrendingDown } from "lucide-react";
import { useMemo, useState } from "react";
import ReportChartCard, { ReportChartSkeleton } from "./ReportChartCard.jsx";
import LineChart from "../../design/charts/LineChart.jsx";
import { filterReports, formatToUnits, formatAxisDate } from "../../helpers/GraphsHelper.js";

const explanation = (
    <div className="space-y-4">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            Cash Flow Trifecta combines operating, investing, and financing cash flows into one view so you can compare the full cash picture for each period.
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="space-y-4">
            <div className="space-y-2">
                <p className="text-base font-semibold text-[var(--text-main)]">Startup / Growth Stage</p>
                <div className="space-y-2 pl-2">
                    <div className="flex items-start gap-2">
                        <TrendingDown className="mt-0.5 w-10 flex-shrink-0 rounded-md text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">OCF: Negative/low</p>
                            <p className="text-sm text-[var(--text-main)]">Not profitable yet, high expenses</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <TrendingDown className="mt-0.5 w-10 flex-shrink-0 rounded-md text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">ICF: Strongly negative</p>
                            <p className="text-sm text-[var(--text-main)]">Heavy investment for growth</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <TrendingUp className="mt-0.5 w-10 flex-shrink-0 rounded-md text-green-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">CFF: Strongly positive</p>
                            <p className="text-sm text-[var(--text-main)]">Raising cash (debt/equity) to fund losses</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-base font-semibold text-[var(--text-main)]">Mature Stage</p>
                <div className="space-y-2 pl-2">
                    <div className="flex items-start gap-2">
                        <TrendingUp className="mt-0.5 w-10 flex-shrink-0 rounded-md text-green-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">OCF: Strong positive</p>
                            <p className="text-sm text-[var(--text-main)]">Stable, cash-generating business</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <TrendingDown className="mt-0.5 w-10 flex-shrink-0 rounded-md text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">ICF: Moderately negative</p>
                            <p className="text-sm text-[var(--text-main)]">Maintenance + small investments</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <TrendingDown className="mt-0.5 w-10 flex-shrink-0 rounded-md text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">CFF: Negative</p>
                            <p className="text-sm text-[var(--text-main)]">Returning cash (dividends, buybacks, debt repayment)</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-base font-semibold text-[var(--text-main)]">Declining Stage</p>
                <div className="space-y-2 pl-2">
                    <div className="flex items-start gap-2">
                        <TrendingDown className="mt-0.5 w-10 flex-shrink-0 rounded-md text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">OCF: Weak/negative</p>
                            <p className="text-sm text-[var(--text-main)]">Shrinking business</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <TrendingUp className="mt-0.5 w-10 flex-shrink-0 rounded-md text-green-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">ICF: Positive</p>
                            <p className="text-sm text-[var(--text-main)]">Selling assets</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <TrendingDown className="mt-0.5 w-10 flex-shrink-0 rounded-md text-red-600" />
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-main)]">CFF: Mixed</p>
                            <p className="text-sm text-[var(--text-main)]">Raising cash to survive or paying down remaining obligations</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

function toSeriesValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

function CashFlowTrifectaGraph({ statement, period, expandable = true }) {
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

  if (statement === null) return <ReportChartSkeleton />;
  if (Array.isArray(statement) && statement.length === 0) return null;
  if (!reports.length) return null;

  return (
    <ReportChartCard
      title="Cash Flow Trifecta"
      explanation={explanation}
      frequency={period === "annually" ? "Annual" : "Quarterly"}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
      expandable={expandable}
    >
      <LineChart
        label="Cash Flow Trifecta chart"
        labels={reports.map((report) => String(report.fiscalDateEnding ?? ""))}
        series={[
          {
            label: "Operating Cash Flow",
            color: "var(--chart-up)",
            values: reports.map((report) => toSeriesValue(report.operatingCashflow)),
          },
          {
            label: "Cashflow from Investment",
            color: "var(--chart-benchmark)",
            values: reports.map((report) => toSeriesValue(report.cashflowFromInvestment)),
          },
          {
            label: "Cashflow from Financing",
            color: "var(--chart-down)",
            values: reports.map((report) => toSeriesValue(report.cashflowFromFinancing)),
          },
        ]}
        zeroLine
        format={formatToUnits}
        xFormat={(label) => formatAxisDate(label, period)}
        width={560}
        height={210}
      />
    </ReportChartCard>
  );
}

export default CashFlowTrifectaGraph;
