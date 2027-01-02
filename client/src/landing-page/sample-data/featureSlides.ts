// Static sample data for the landing feature mockups (Dip Finder, Portfolio,
// Earnings calendar). Mirrors the illustrative numbers in the landing design
// and never touches the API.

export type DipTicker = {
  symbol: string;
  name: string;
  variance: number;
};

export const dipTickerList: DipTicker[] = [
  { symbol: "DIS", name: "Disney", variance: -5.3 },
  { symbol: "MSFT", name: "Microsoft", variance: -2.63 },
  { symbol: "COST", name: "Costco", variance: 8.28 },
  { symbol: "AAPL", name: "Apple", variance: 12.71 },
];

export const dipSelectedSymbol = "MSFT";

export const dipMovingAverageLabel = "200-day SMA";

export const portfolioBenchmarkLabel = "S&P 500 (SPY)";

export const portfolioKpis = {
  value: 2162.5,
  costBasis: 1600,
  profit: 562.5,
  returnPct: 35.16,
  todayChange: 0,
  todayPct: 0,
  irr: 301.21,
  holdingsReturn: 35.16,
  forwardIncome: 0,
  forwardYieldPct: 0,
  dividendGrowthPct: null as number | null,
};

export type PortfolioValuePoint = {
  date: string;
  value: number;
  invested: number;
  dividends: number;
  benchmarkValue: number;
  benchmarkDividends: number;
};

export const portfolioValuePoints: PortfolioValuePoint[] = [
  { date: "2026-10-01", value: 1000, invested: 1000, dividends: 0, benchmarkValue: 1000, benchmarkDividends: 0 },
  { date: "2026-10-08", value: 1030, invested: 1000, dividends: 0, benchmarkValue: 1010, benchmarkDividends: 0 },
  { date: "2026-10-15", value: 1075, invested: 1000, dividends: 0, benchmarkValue: 1025, benchmarkDividends: 0 },
  { date: "2026-10-22", value: 1120, invested: 1000, dividends: 0, benchmarkValue: 1040, benchmarkDividends: 0 },
  { date: "2026-10-31", value: 1500, invested: 1600, dividends: 0, benchmarkValue: 1660, benchmarkDividends: 0 },
  { date: "2026-11-07", value: 1620, invested: 1600, dividends: 0, benchmarkValue: 1675, benchmarkDividends: 0 },
  { date: "2026-11-14", value: 1650, invested: 1600, dividends: 0, benchmarkValue: 1690, benchmarkDividends: 0 },
  { date: "2026-11-21", value: 1700, invested: 1600, dividends: 0, benchmarkValue: 1710, benchmarkDividends: 0 },
  { date: "2026-11-30", value: 1780, invested: 1600, dividends: 0, benchmarkValue: 1740, benchmarkDividends: 0 },
  { date: "2026-12-07", value: 1870, invested: 1600, dividends: 0, benchmarkValue: 1770, benchmarkDividends: 0 },
  { date: "2026-12-14", value: 1930, invested: 1600, dividends: 0, benchmarkValue: 1800, benchmarkDividends: 0 },
  { date: "2026-12-21", value: 2050, invested: 1600, dividends: 0, benchmarkValue: 1825, benchmarkDividends: 0 },
  { date: "2026-12-26", value: 2100, invested: 1600, dividends: 0, benchmarkValue: 1838, benchmarkDividends: 0 },
  { date: "2026-12-30", value: 2162.5, invested: 1600, dividends: 0, benchmarkValue: 1850, benchmarkDividends: 0 },
];

export type EarningsSessionKind = "before_open" | "after_close" | "unannounced";

export const earningsLegend: { kind: EarningsSessionKind; label: string }[] = [
  { kind: "before_open", label: "Before open" },
  { kind: "after_close", label: "After close" },
  { kind: "unannounced", label: "Time TBD" },
];

export const earningsDotClass: Record<EarningsSessionKind, string> = {
  before_open: "fw-dot-before",
  after_close: "fw-dot-after",
  unannounced: "fw-dot-tbd",
};

export type EarningsTicker = { symbol: string; name: string; monogram: string };

export type EarningsSession = {
  kind: EarningsSessionKind;
  label: string;
  tickers: EarningsTicker[];
};

export type EarningsDay = {
  name: string;
  date: string;
  isToday?: boolean;
  sessions: EarningsSession[];
};

export const earningsWeek = {
  rangeLabel: "Dec 28 – Jan 1",
  ariaLabel: "Trading week, December 28 to January 1",
  days: [
    { name: "Mon", date: "Dec 28", sessions: [] },
    { name: "Tue", date: "Dec 29", sessions: [] },
    {
      name: "Wed",
      date: "Dec 30",
      isToday: true,
      sessions: [
        {
          kind: "before_open",
          label: "Before open",
          tickers: [
            { symbol: "AAPL", name: "Apple", monogram: "A" },
            { symbol: "MSFT", name: "Microsoft", monogram: "M" },
          ],
        },
        {
          kind: "after_close",
          label: "After close",
          tickers: [
            { symbol: "NFLX", name: "Netflix", monogram: "N" },
            { symbol: "TSLA", name: "Tesla", monogram: "T" },
          ],
        },
      ],
    },
    {
      name: "Thu",
      date: "Dec 31",
      sessions: [
        {
          kind: "unannounced",
          label: "Time TBD",
          tickers: [
            { symbol: "SCHW", name: "Charles Schwab", monogram: "S" },
            { symbol: "TSM", name: "TSMC", monogram: "TS" },
            { symbol: "WAL", name: "Western Alliance", monogram: "W" },
          ],
        },
      ],
    },
    {
      name: "Fri",
      date: "Jan 1",
      sessions: [
        {
          kind: "before_open",
          label: "Before open",
          tickers: [{ symbol: "JPM", name: "JPMorgan Chase", monogram: "J" }],
        },
        {
          kind: "unannounced",
          label: "Time TBD",
          tickers: [{ symbol: "XOM", name: "Exxon Mobil", monogram: "X" }],
        },
      ],
    },
  ] as EarningsDay[],
};
