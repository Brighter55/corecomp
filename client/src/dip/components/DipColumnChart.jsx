import BarChart from "../../design/charts/BarChart.jsx";
import {
    VARIANCE_DOMAIN,
    VARIANCE_TICKS,
    barColorFor,
    formatVariance,
    formatVarianceTick,
} from "../dipChartHelpers.js";

/**
 * Diverging column chart: one column per scanned symbol, worst dip on the left,
 * coloured on the green-to-red ramp by distance from the moving average. The
 * value axis is fixed (+15% down to -30%) so a column means the same thing
 * whatever is on the watchlist.
 */
function DipColumnChart({ rows, onSelect }) {
    const categories = rows.map((row) => ({
        label: row.symbol,
        sym: row.symbol,
        values: { v: row.variance },
        color: barColorFor(row.variance, "light"),
    }));

    return (
        <BarChart
            label="Variance versus moving average, by ticker"
            categories={categories}
            series={[{ key: "v", label: "Variance vs SMA", color: "var(--chart-up)" }]}
            valueLabels
            zeroLine
            dashedGrid
            yTicks={6}
            yMin={VARIANCE_DOMAIN[0]}
            yMax={VARIANCE_DOMAIN[1]}
            ticks={VARIANCE_TICKS}
            axisFormat={formatVarianceTick}
            labelFormat={(value) => formatVariance(value)}
            format={formatVariance}
            onSelect={onSelect ? (_index, category) => onSelect(category.sym) : undefined}
            width={760}
            height={372}
            maxXLabels={20}
        />
    );
}

export default DipColumnChart;
