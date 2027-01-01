
export function getEndIndex(reports, year, dateField) {
    // get targetMonth and targetYear
    const startDate = reports[0][dateField];
    const startDateObject = new Date(startDate);
    const targetMonth = startDateObject.getMonth();
    const targetYear = startDateObject.getFullYear() - year;
    // get the endIndex to filter the reports
    const endIndex = reports.findIndex((report) => {
        const currentReportDateObject = new Date(report[dateField]);
        const currentReportDateMonth = currentReportDateObject.getMonth();
        const currentReportDateYear = currentReportDateObject.getFullYear();
        return (currentReportDateMonth === targetMonth && currentReportDateYear === targetYear);
    });

    return endIndex;
}


export function filterReports(reports, timeRange, dateField) {
    let filteredReports = reports.slice(0);
    switch (timeRange) {
        case "YTD": {
            // get targetYear from the current date
            const startDate = reports[0][dateField];
            const startDateObject = new Date(startDate);
            const targetYear = startDateObject.getFullYear();
            console.log(targetYear);
            // get the endIndex to filter the reports
            const endIndex = reports.findIndex((report) => {
                const currentReportDateObject = new Date(report[dateField]);
                const currentReportDateYear = currentReportDateObject.getFullYear();
                return (currentReportDateYear != targetYear);
            });

            if (endIndex === -1) {
                break;
            }

            filteredReports = reports.slice(0, endIndex);
            break;
        }
        case "1Y": {
            const endIndex = getEndIndex(reports, 1, dateField);

            if (endIndex === -1) {
                break;
            }

            filteredReports = reports.slice(0, endIndex + 1);
            break;
        }
        case "5Y": {
            const endIndex = getEndIndex(reports, 5, dateField);

            if (endIndex === -1) {
                break;
            }

            filteredReports = reports.slice(0, endIndex + 1);
            break;
        }
        case "10Y": {
            const endIndex = getEndIndex(reports, 10, dateField);

            if (endIndex === -1) {
                break;
            }

            filteredReports = reports.slice(0, endIndex + 1);
            break;
        }
        default:
            // do nothing
    }
    return filteredReports.reverse();
}

export function getPercentChange(reports, value) {
    // ((newValue - oldValue) / abs(oldValue)) * 100
    if (!reports.length) {
        return 0;
    }

    const newValue = parseFloat(reports[reports.length - 1][value]);
    const oldValue = parseFloat(reports[0][value]);
    // NaN when either value is missing or the base is 0, so the header shows "N/A"
    // instead of "NaN%" or "Infinity%".
    if (!Number.isFinite(newValue) || !Number.isFinite(oldValue) || oldValue === 0) {
        return NaN;
    }
    const percentChange = ( (newValue - oldValue) / Math.abs(oldValue) ) * 100;
    return parseFloat(percentChange.toFixed(2));
}
// Unit thresholds, largest first, shared by the currency and non-currency paths
// so the two can never drift apart.
const UNIT_TIERS = [
    { threshold: 1_000_000_000_000, divisor: 1_000_000_000_000, suffix: "T" },
    { threshold: 1_000_000_000, divisor: 1_000_000_000, suffix: "B" },
    { threshold: 1_000_000, divisor: 1_000_000, suffix: "M" },
];

const AXIS_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Short form for date labels on chart x-axes. Tooltips keep the full ISO date.
// Annual reports show just the year because fiscal year-end months vary.
export function formatAxisDate(value, period) {
    const text = String(value ?? "");
    const match = /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(text);
    if (!match) return text;
    const [, year, month] = match;
    if (period === "annually") return year;
    const monthIndex = Number(month) - 1;
    if (monthIndex < 0 || monthIndex > 11) return text;
    return `${AXIS_MONTHS[monthIndex]} '${year.slice(-2)}`;
}

// receive string integer
// `prefix` is applied only when a tier matches, so a count that is not money can
// reuse the same thresholds: formatToUnits(value, { prefix: "" }).
//
// Options come as an object rather than a bare second argument on purpose:
// chart helpers may pass formatters extra positional args (index, series name),
// which a bare parameter would read as the prefix.
export function formatToUnits(value, { prefix = "$" } = {}) {
    const integerValue = parseInt(value);
    // Missing / unparseable values ("None", null, undefined, NaN) -> "--", never "$None".
    if (!Number.isFinite(integerValue)) {
        return "--";
    }
    const tier = UNIT_TIERS.find((unit) => Math.abs(integerValue) >= unit.threshold);
    if (!tier) {
        return `${prefix}${value}`;
    }

    return `${prefix}${(integerValue / tier.divisor).toFixed(2)}${tier.suffix}`;
}

// True when any report has a real (non-empty, non-"None", numeric) value for dataKey.
// Used to hide graphs whose selected period has no usable data.
export function hasAnyValue(reports, dataKey) {
    return reports.some((report) => {
        const raw = report[dataKey];
        if (raw === null || raw === undefined) {
            return false;
        }
        if (typeof raw === "string") {
            const trimmed = raw.trim().toLowerCase();
            if (trimmed === "" || trimmed === "none") {
                return false;
            }
        }
        return Number.isFinite(Number(raw));
    });
}

// True when a graph fed by `statement` would render something: a chart, or a
// loading skeleton while the fetch is still in flight (statement === null).
// Sections that end up with no visible graphs (e.g. a 204 "no content" dividends
// response) are hidden entirely by SymbolOverviewPage.
export function hasStatementContent(statement, period, dataKey, source = "standard") {
    if (statement === null) return true; // loading — keep the section to show skeletons
    if (Array.isArray(statement)) return statement.length > 0; // [] → 204 empty; plain array (pricing) → content
    if (source === "statement") return true; // custom graphs that only hide on 204
    if (!dataKey) return true; // defensive — the standard branch always passes a key
    const sourceReports =
        source === "dividends"
            ? statement["data"] ?? []
            : source === "earnings"
                ? statement[period === "annually" ? "annualEarnings" : "quarterlyEarnings"] ?? []
                : statement[period === "annually" ? "annualReports" : "quarterlyReports"] ?? [];
    const dateField = source === "dividends" ? "ex_dividend_date" : "fiscalDateEnding";
    const reports = filterReports(sourceReports, "all", dateField);
    return hasAnyValue(reports, dataKey);
}