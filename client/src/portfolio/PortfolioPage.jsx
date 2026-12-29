import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ProductHeader from "../headers/product-header/ProductHeader.jsx";
import {
  buildCashflows,
  formatPctLabel,
  formatRangeDate,
  holdingsFor,
  irr,
  monthlyReturns,
  slicePoints,
  toPoints,
} from "./analysisView.js";
import {
  makeMoneyFormatters,
  persistStealth,
  readStealth,
  StealthContext,
} from "./StealthContext.jsx";
import {
  deleteSplit,
  deleteTransaction,
  fetchAnalysis,
  fetchLedger,
  fetchSharedPortfolio,
  fetchSplits,
  saveSplit,
  saveTransaction,
  sharePortfolio,
} from "./portfolioApi.js";
import AddMenu from "./components/AddMenu.jsx";
import DynamicsCard from "./components/DynamicsCard.jsx";
import DetailDrawer from "./components/DetailDrawer.jsx";
import {
  AddTransactionDialog,
  BenchmarkDialog,
  CustomRangeDialog,
  ImportDialog,
  InfoDialog,
  ShareDialog,
  SplitDialog,
} from "./components/Dialogs.jsx";
import HoldingsCard from "./components/HoldingsCard.jsx";
import KpiRow from "./components/KpiRow.jsx";
import PerformanceCard from "./components/PerformanceCard.jsx";
import ShareMenu from "./components/ShareMenu.jsx";
import ValueCard from "./components/ValueCard.jsx";
import "./portfolio.css";

const BENCHMARKS = [
  { symbol: "SPY", label: "S&P 500 (SPY)", description: "Large-cap US equities" },
  { symbol: "VOO", label: "S&P 500 (VOO)", description: "Large-cap US equities, lower fee" },
  { symbol: "QQQ", label: "Nasdaq 100 (QQQ)", description: "Large-cap growth and technology" },
  { symbol: "VTI", label: "Total market (VTI)", description: "US total stock market" },
];

const INFO = {
  value:
    "Tracks the market value of your holdings against the selected benchmark. The dashed line is net cash invested, including contributions over time. Hover or tap the chart to inspect a date.",
  profit:
    "Total gain measured against net contributions. The percentage is the simple return on the cost basis of the holdings you still own, and the daily line compares the latest close with the prior session.",
  irr:
    "Internal rate of return, a money-weighted annualized return that accounts for the timing of contributions and withdrawals. The secondary figure is the return on current holdings only.",
  passive:
    "Estimated dividend income from your current holdings over the next twelve months, shown as a yield on current portfolio value. Growth compares the trailing year with the year before it.",
  perf:
    "Shows the gain or loss in dollars from the start of the selected range. The zero line separates gains from losses.",
  dyn:
    "Monthly total returns. Green bars are positive months and red bars are negative months. Compare overlays the benchmark month by month.",
  holdings:
    "Total return for each holding over the selected period, sorted from best to worst. Switch to the grid view for value and portfolio weight.",
};

const INFO_TITLES = {
  value: "Portfolio value",
  profit: "Total profit",
  irr: "IRR",
  passive: "Passive income",
  perf: "Portfolio performance",
  dyn: "Monthly returns",
  holdings: "Holdings performance",
};

function downloadCsv(name, rows) {
  if (!rows.length) return;
  const header = Object.keys(rows[0]);
  const body = rows.map((row) =>
    header.map((key) => JSON.stringify(row[key] ?? "")).join(","),
  );
  const blob = new Blob([[header.join(","), ...body].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function PortfolioPage({ sharedToken = null } = {}) {
  const shared = Boolean(sharedToken);
  const [ledger, setLedger] = useState([]);
  const [splits, setSplits] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  const [localStealth, setLocalStealth] = useState(readStealth);
  const [sharedHideMoney, setSharedHideMoney] = useState(false);
  const stealth = shared ? sharedHideMoney : localStealth;
  const money = useMemo(() => makeMoneyFormatters(stealth), [stealth]);
  const shareSyncRef = useRef(Promise.resolve());

  const [benchmark, setBenchmark] = useState("SPY");
  const [valueRange, setValueRange] = useState("1y");
  const [perfRange, setPerfRange] = useState("1y");
  const [dynRange, setDynRange] = useState("12m");
  const [holdingsRange, setHoldingsRange] = useState("all");
  const [custom, setCustom] = useState(null);
  const [compare, setCompare] = useState(false);
  const [view, setView] = useState("list");

  const [benchOpen, setBenchOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addKind, setAddKind] = useState("BUY");
  const [splitOpen, setSplitOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [infoKey, setInfoKey] = useState(null);
  const [drawer, setDrawer] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [splitError, setSplitError] = useState("");

  const load = useCallback(async () => {
    setStatus("loading");
    setError("");
    try {
      if (shared) {
        const body = await fetchSharedPortfolio(sharedToken, { benchmark });
        const {
          transactions: ledgerRows,
          splits: splitRows,
          hide_money,
          ...analysisData
        } = body || {};
        setLedger(Array.isArray(ledgerRows) ? ledgerRows : []);
        setAnalysis(analysisData);
        setSplits(Array.isArray(splitRows) ? splitRows : []);
        setSharedHideMoney(Boolean(hide_money));
        setStatus("ready");
        return;
      }
      const [rows, data, splitRows] = await Promise.all([
        fetchLedger(),
        fetchAnalysis({ benchmark }),
        fetchSplits(),
      ]);
      setLedger(Array.isArray(rows) ? rows : []);
      setAnalysis(data);
      setSplits(Array.isArray(splitRows) ? splitRows : []);
      setStatus("ready");
    } catch (err) {
      setError(
        err.message ||
          (shared ? "Could not load this portfolio." : "Could not load your portfolio."),
      );
      setStatus("error");
    }
  }, [benchmark, shared, sharedToken]);

  useEffect(() => {
    load();
  }, [load]);

  const points = useMemo(
    () => (analysis ? toPoints(analysis.series) : []),
    [analysis],
  );
  const summary = analysis?.summary || {};
  const positions = useMemo(() => analysis?.positions || [], [analysis]);

  const last = points[points.length - 1];
  const previous = points[points.length - 2];
  const todayChange = last && previous ? last.value - previous.value : 0;
  const todayPct = previous && previous.value ? (todayChange / previous.value) * 100 : 0;

  const cashflows = useMemo(
    () =>
      buildCashflows(
        ledger,
        last ? last.value + last.dividends : 0,
        last ? last.date : new Date().toISOString().slice(0, 10),
      ),
    [ledger, last],
  );
  const irrValue = useMemo(() => irr(cashflows), [cashflows]);

  const visibleValue = useMemo(() => {
    const sliced = slicePoints(points, valueRange, custom);
    return sliced.length ? sliced : points;
  }, [points, valueRange, custom]);

  const visiblePerf = useMemo(() => {
    const sliced = slicePoints(points, perfRange, custom);
    return sliced.length ? sliced : points;
  }, [points, perfRange, custom]);

  const months = useMemo(() => monthlyReturns(points, dynRange), [points, dynRange]);

  const dynRanges = useMemo(() => {
    const years = [...new Set(points.map((point) => point.date.slice(0, 4)))].sort().reverse();
    return [
      { value: "all", label: "all" },
      { value: "12m", label: "12m" },
      ...years.map((year) => ({ value: year, label: year })),
    ];
  }, [points]);

  const holdings = useMemo(
    () => holdingsFor(positions, holdingsRange),
    [positions, holdingsRange],
  );

  const benchmarkLabel =
    (BENCHMARKS.find((option) => option.symbol === benchmark) || {}).label || benchmark;

  const insight = useMemo(() => {
    if (!visibleValue.length) return "Add a transaction to start tracking this portfolio.";
    const first = visibleValue[0];
    const latest = visibleValue[visibleValue.length - 1];
    const portfolioGain =
      latest.value + latest.dividends - (first.value + first.dividends);
    const benchmarkGain =
      latest.benchmarkValue + latest.benchmarkDividends -
      (first.benchmarkValue + first.benchmarkDividends);
    const difference = portfolioGain - benchmarkGain;
    const percent = latest.value ? (Math.abs(difference) / latest.value) * 100 : 0;
    return `Portfolio is ${difference >= 0 ? "ahead of" : "behind"} ${benchmarkLabel} by ${money.formatMoney(Math.abs(difference))} (${percent.toFixed(2)}%) over the selected period.`;
  }, [visibleValue, benchmarkLabel, money]);

  const kpis = {
    value: summary.value || 0,
    costBasis: summary.cost_basis || 0,
    profit: summary.profit || 0,
    returnPct: summary.return_pct,
    todayChange,
    todayPct,
    irr: irrValue,
    holdingsReturn: summary.return_pct,
    forwardIncome: summary.forward_income || 0,
    forwardYieldPct: summary.forward_yield_pct,
    dividendGrowthPct: summary.dividend_growth_pct,
  };

  const drawerContent = useMemo(() => {
    if (!drawer) return null;
    if (drawer === "value") {
      return {
        title: "Portfolio value",
        kicker: "Chart details",
        subtitle: `${visibleValue.length} sessions`,
        columns: [
          { key: "date", label: "Date" },
          { key: "value", label: "Portfolio", render: (row) => money.formatMoney(row.value), csv: (row) => row.value },
          { key: "benchmarkValue", label: "Benchmark", render: (row) => money.formatMoney(row.benchmarkValue), csv: (row) => row.benchmarkValue },
          { key: "invested", label: "Invested", render: (row) => money.formatMoney(row.invested), csv: (row) => row.invested },
        ],
        rows: visibleValue,
        csv: visibleValue.map((row) => ({
          date: row.date,
          portfolio: row.value,
          benchmark: row.benchmarkValue,
          invested: row.invested,
        })),
      };
    }
    if (drawer === "perf") {
      return {
        title: "Portfolio performance",
        kicker: "Chart details",
        subtitle: formatRangeDate(visiblePerf[0]?.date) + " – " + formatRangeDate(visiblePerf[visiblePerf.length - 1]?.date),
        columns: [
          { key: "date", label: "Date" },
          { key: "profit", label: "Portfolio", render: (row) => money.formatMoney(row.value + row.dividends - row.invested), csv: (row) => row.value + row.dividends - row.invested },
          { key: "benchmarkProfit", label: "Benchmark", render: (row) => money.formatMoney(row.benchmarkValue + row.benchmarkDividends - row.invested), csv: (row) => row.benchmarkValue + row.benchmarkDividends - row.invested },
        ],
        rows: visiblePerf,
        csv: visiblePerf.map((row) => ({
          date: row.date,
          portfolio_profit: row.value + row.dividends - row.invested,
          benchmark_profit: row.benchmarkValue + row.benchmarkDividends - row.invested,
        })),
      };
    }
    if (drawer === "dyn") {
      return {
        title: "Monthly returns",
        kicker: "Chart details",
        subtitle: `${months.length} months`,
        columns: [
          { key: "label", label: "Month" },
          { key: "pct", label: "Portfolio", render: (row) => formatPctLabel(row.pct) },
          { key: "benchmarkPct", label: "Benchmark", render: (row) => formatPctLabel(row.benchmarkPct) },
        ],
        rows: months,
        csv: months.map((row) => ({
          month: row.key,
          portfolio: row.pct,
          benchmark: row.benchmarkPct,
        })),
      };
    }
    return {
      title: "All holdings",
      kicker: "Holdings",
      subtitle: `${holdings.length} positions`,
      columns: [
        { key: "symbol", label: "Symbol", strong: true },
        { key: "market_value", label: "Value", render: (row) => money.formatMoney(row.market_value) },
        { key: "weight", label: "Weight", render: (row) => row.weight.toFixed(1) + "%" },
        { key: "units", label: "Units", render: (row) => row.units },
        { key: "ret", label: "Return", render: (row) => formatPctLabel(row.ret) },
      ],
      rows: holdings,
      csv: holdings.map((row) => ({
        symbol: row.symbol,
        value: row.market_value,
        weight: row.weight.toFixed(2),
        units: row.units,
        return_pct: row.ret,
      })),
    };
  }, [drawer, visibleValue, visiblePerf, months, holdings, money]);

  async function handleSave(payload) {
    setSaveError("");
    try {
      await saveTransaction(payload);
      setAddOpen(false);
      await load();
    } catch (err) {
      setSaveError(err.message || "Could not save that trade.");
    }
  }

  async function handleSaveSplit(payload) {
    setSplitError("");
    try {
      await saveSplit(payload);
      setSplitOpen(false);
      await load();
    } catch (err) {
      setSplitError(err.message || "Could not save that split.");
    }
  }

  async function handleDelete(id) {
    try {
      await deleteTransaction(id);
      await load();
    } catch (err) {
      setError(err.message || "Could not delete that trade.");
    }
  }

  async function handleDeleteSplit(id) {
    try {
      await deleteSplit(id);
      await load();
    } catch (err) {
      setError(err.message || "Could not delete that split.");
    }
  }

  function toggleStealth() {
    if (shared) return;
    const next = !localStealth;
    setLocalStealth(next);
    persistStealth(next);
    // Keep rapid toggles ordered so the last click wins on the server.
    shareSyncRef.current = shareSyncRef.current
      .catch(() => {})
      .then(() => sharePortfolio(next))
      .catch(() => {});
  }

  const stealthLabel = stealth ? "Show money amounts" : "Hide money amounts";

  return (
    <StealthContext.Provider value={stealth}>
    <div className={"portfolio-page" + (stealth ? " is-stealth" : "")}>
      <ProductHeader />
      <main id="main">
        <div className="shell">
          <section className="page-head" id="overview" aria-labelledby="page-title">
            <div className="head-main">
              <div>
                <p className="eyebrow">{shared ? "Shared portfolio" : "Portfolio analysis"}</p>
                <h1 id="page-title">Portfolio</h1>
              </div>
              <div className="head-value">
                <p className="head-label">Total value</p>
                <p className="head-total">
                  {!shared ? (
                    <button
                      className="stealth-toggle"
                      type="button"
                      aria-pressed={stealth}
                      aria-label={stealthLabel}
                      title={stealthLabel}
                      onClick={toggleStealth}
                    >
                      <svg className="od-icon stealth-icon-hide" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                        <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                        <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                        <path d="m2 2 20 20" />
                      </svg>
                      <svg className="od-icon stealth-icon-show" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>
                  ) : null}
                  <span className="head-total-amount">{money.formatMoney(summary.value || 0)}</span>
                </p>
                <p className={"head-change " + (todayChange >= 0 ? "gain" : "loss")}>
                  {todayChange >= 0 ? "▲" : "▼"}
                  <span>
                    {money.formatMoney(Math.abs(todayChange))} ({Math.abs(todayPct).toFixed(2)}%) today
                  </span>
                </p>
              </div>
            </div>
            {!shared ? (
              <div className="head-actions">
                <AddMenu
                  onSelect={(action) => {
                    if (action === "split") setSplitOpen(true);
                    else if (action === "import") setImportOpen(true);
                    else {
                      setAddKind(action === "dividend" ? "DIVIDEND" : "BUY");
                      setAddOpen(true);
                    }
                  }}
                />
                <ShareMenu onShare={() => setShareOpen(true)} />
              </div>
            ) : null}
          </section>

          {status === "loading" ? (
            <div className="insight">
              <p>{shared ? "Loading portfolio…" : "Loading your portfolio…"}</p>
            </div>
          ) : null}

          {status === "error" ? (
            <div className="insight"><p>{error}</p></div>
          ) : null}

          {status === "ready" ? (
            <>
              <KpiRow kpis={kpis} onInfo={setInfoKey} />

              {positions.length === 0 ? (
                <article className="card">
                  <div className="card-head">
                    <h2 className="card-title">{shared ? "No holdings" : "No holdings yet"}</h2>
                  </div>
                  {shared ? (
                    <p style={{ marginTop: 12, fontSize: 13.5, color: "var(--ink-soft)" }}>
                      This portfolio has no holdings yet.
                    </p>
                  ) : (
                    <>
                      <p style={{ marginTop: 12, fontSize: 13.5, color: "var(--ink-soft)" }}>
                        Add your first trade to see portfolio value, profit, monthly returns
                        and holdings performance. Record the exact shares and price you paid,
                        or import a spreadsheet from your broker.
                      </p>
                      <div className="card-foot">
                        <button className="foot-btn" type="button" onClick={() => setAddOpen(true)}>
                          Add transaction <span className="arrow" aria-hidden="true">→</span>
                        </button>
                      </div>
                    </>
                  )}
                </article>
              ) : (
                <>
                  <ValueCard
                    points={visibleValue}
                    range={valueRange}
                    onRange={setValueRange}
                    onCustom={() => setCustomOpen(true)}
                    custom={custom}
                    benchmarkLabel={benchmarkLabel}
                    insight={insight}
                    onInfo={setInfoKey}
                    onDetails={() => setDrawer("value")}
                    onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-value.csv", drawerCsv("value"))}
                    onSelectBenchmark={() => setBenchOpen(true)}
                    onTutorial={() => setInfoKey("value")}
                  />

                  <PerformanceCard
                    points={visiblePerf}
                    range={perfRange}
                    onRange={setPerfRange}
                    costBasis={summary.cost_basis}
                    benchmarkLabel={benchmarkLabel}
                    compare={compare}
                    onCompare={() => setCompare((value) => !value)}
                    onInfo={setInfoKey}
                    onDetails={() => setDrawer("perf")}
                    onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-performance.csv", drawerCsv("perf"))}
                    onSelectBenchmark={() => setBenchOpen(true)}
                  />

                  <DynamicsCard
                    months={months}
                    range={dynRange}
                    ranges={dynRanges}
                    onRange={setDynRange}
                    benchmarkLabel={benchmarkLabel}
                    compare={compare}
                    onInfo={setInfoKey}
                    onDetails={() => setDrawer("dyn")}
                    onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-monthly-returns.csv", drawerCsv("dyn"))}
                  />

                  <HoldingsCard
                    holdings={holdings}
                    range={holdingsRange}
                    onRange={setHoldingsRange}
                    view={view}
                    onView={setView}
                    onInfo={setInfoKey}
                    onDetails={() => setDrawer("holdings")}
                    onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-holdings.csv", drawerCsv("holdings"))}
                  />
                </>
              )}

              <article className="card" aria-label="Transactions">
                <div className="card-head">
                  <h2 className="card-title">Transactions</h2>
                </div>
                <div className="drawer-body" style={{ maxHeight: 360 }}>
                  {ledger.length === 0 && splits.length === 0 ? (
                    <p style={{ padding: "12px 0", fontSize: 13, color: "var(--muted)" }}>
                      No trades recorded yet.
                    </p>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Symbol</th>
                          <th>Type</th>
                          <th>Amount</th>
                          {!shared ? <th> </th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {ledger.map((tx) => (
                          <tr key={tx.id}>
                            <td>{tx.trade_date}</td>
                            <td className="cell-strong">{tx.symbol}</td>
                            <td>{tx.kind}</td>
                            <td>{money.formatMoney(tx.amount)}</td>
                            {!shared ? (
                              <td style={{ textAlign: "right" }}>
                                <button
                                  className="link-btn"
                                  type="button"
                                  onClick={() => handleDelete(tx.id)}
                                >
                                  Remove
                                </button>
                              </td>
                            ) : null}
                          </tr>
                        ))}
                        {splits.map((split) => (
                          <tr key={`split-${split.id}`}>
                            <td>{split.effective_date}</td>
                            <td className="cell-strong">{split.symbol}</td>
                            <td>SPLIT</td>
                            <td>{split.numerator}:{split.denominator}</td>
                            {!shared ? (
                              <td style={{ textAlign: "right" }}>
                                <button
                                  className="link-btn"
                                  type="button"
                                  onClick={() => handleDeleteSplit(split.id)}
                                >
                                  Remove
                                </button>
                              </td>
                            ) : null}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </article>
            </>
          ) : null}
        </div>
      </main>

      <BenchmarkDialog
        open={benchOpen}
        value={benchmark}
        options={BENCHMARKS}
        onApply={(symbol) => {
          setBenchmark(symbol);
          setBenchOpen(false);
        }}
        onClose={() => setBenchOpen(false)}
      />

      <CustomRangeDialog
        open={customOpen}
        value={custom}
        onApply={(range) => {
          setCustom(range);
          setValueRange("custom");
          setCustomOpen(false);
        }}
        onClose={() => setCustomOpen(false)}
      />

      <InfoDialog
        open={Boolean(infoKey)}
        title={INFO_TITLES[infoKey] || ""}
        body={INFO[infoKey] || ""}
        onClose={() => setInfoKey(null)}
      />

      {!shared ? (
        <>
          <AddTransactionDialog
            open={addOpen}
            initialKind={addKind}
            onSave={handleSave}
            onClose={() => {
              setAddOpen(false);
              setSaveError("");
            }}
            error={saveError}
          />

          <SplitDialog
            open={splitOpen}
            onSave={handleSaveSplit}
            onClose={() => {
              setSplitOpen(false);
              setSplitError("");
            }}
            error={splitError}
          />

          <ImportDialog
            open={importOpen}
            onClose={() => setImportOpen(false)}
            onImported={async () => {
              setImportOpen(false);
              await load();
            }}
          />

          <ShareDialog
            open={shareOpen}
            hideMoney={stealth}
            onClose={() => setShareOpen(false)}
          />
        </>
      ) : null}

      <DetailDrawer
        open={Boolean(drawer)}
        title={drawerContent?.title}
        kicker={drawerContent?.kicker}
        subtitle={drawerContent?.subtitle}
        columns={drawerContent?.columns || []}
        rows={drawerContent?.rows || []}
        onCsv={
          shared && stealth
            ? undefined
            : () => drawerContent && downloadCsv(`portfolio-${drawer}.csv`, drawerContent.csv)
        }
        onClose={() => setDrawer(null)}
      />
    </div>
    </StealthContext.Provider>
  );

  function drawerCsv(key) {
    if (key === "value") {
      return visibleValue.map((row) => ({
        date: row.date,
        portfolio: row.value,
        benchmark: row.benchmarkValue,
        invested: row.invested,
      }));
    }
    if (key === "perf") {
      return visiblePerf.map((row) => ({
        date: row.date,
        portfolio_profit: row.value + row.dividends - row.invested,
        benchmark_profit: row.benchmarkValue + row.benchmarkDividends - row.invested,
      }));
    }
    if (key === "dyn") {
      return months.map((row) => ({
        month: row.key,
        portfolio: row.pct,
        benchmark: row.benchmarkPct,
      }));
    }
    return holdings.map((row) => ({
      symbol: row.symbol,
      value: row.market_value,
      weight: row.weight.toFixed(2),
      units: row.units,
      return_pct: row.ret,
    }));
  }
}
