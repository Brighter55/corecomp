import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import AppHeader from "../design/AppHeader.jsx";
import AppFooter from "../design/AppFooter.jsx";
import {
  buildCashflows,
  formatPctLabel,
  formatPercent,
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
} from "./portfolioApi.js";
import AddMenu from "./components/AddMenu.jsx";
import { Icon, TickerLink, Tri } from "./components/Common.jsx";
import DynamicsCard from "./components/DynamicsCard.jsx";
import DetailDrawer from "./components/DetailDrawer.jsx";
import {
  AddTransactionDialog,
  BenchmarkDialog,
  CustomRangeDialog,
  ImportDialog,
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
          { key: "value", label: "Portfolio", num: true, render: (row) => money.formatMoney(row.value), csv: (row) => row.value },
          { key: "benchmarkValue", label: "Benchmark", num: true, render: (row) => money.formatMoney(row.benchmarkValue), csv: (row) => row.benchmarkValue },
          { key: "invested", label: "Invested", num: true, render: (row) => money.formatMoney(row.invested), csv: (row) => row.invested },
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
        subtitle: visiblePerf.length
          ? formatRangeDate(visiblePerf[0]?.date) + " – " + formatRangeDate(visiblePerf[visiblePerf.length - 1]?.date)
          : "",
        columns: [
          { key: "date", label: "Date" },
          { key: "profit", label: "Portfolio", num: true, render: (row) => money.formatMoney(row.value + row.dividends - row.invested), csv: (row) => row.value + row.dividends - row.invested },
          { key: "benchmarkProfit", label: "Benchmark", num: true, render: (row) => money.formatMoney(row.benchmarkValue + row.benchmarkDividends - row.invested), csv: (row) => row.benchmarkValue + row.benchmarkDividends - row.invested },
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
          { key: "pct", label: "Portfolio", num: true, render: (row) => formatPctLabel(row.pct) },
          { key: "benchmarkPct", label: "Benchmark", num: true, render: (row) => formatPctLabel(row.benchmarkPct) },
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
        { key: "symbol", label: "Symbol" },
        { key: "market_value", label: "Value", num: true, render: (row) => money.formatMoney(row.market_value) },
        { key: "weight", label: "Weight", num: true, render: (row) => row.weight.toFixed(1) + "%" },
        { key: "units", label: "Units", num: true, render: (row) => row.units },
        { key: "ret", label: "Return", num: true, render: (row) => formatPctLabel(row.ret) },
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
  }

  const stealthLabel = stealth ? "Show money amounts" : "Hide money amounts";
  const flatToday = Math.abs(todayChange) < 0.005;

  return (
    <StealthContext.Provider value={stealth}>
      <AppHeader />
      <main id="main">
        <section className="masthead pf-hero" aria-labelledby="page-title">
          <div className="app-container">
            <div className="pf-hero-row">
              <div>
                <span className="eyebrow eyebrow--dark">
                  {shared ? "Shared portfolio" : "Portfolio analysis"}
                </span>
                <h1 className="pf-title" id="page-title">Portfolio</h1>
              </div>
              <div className="pf-hero-right">
                <div className="pf-hero-total">
                  <div className="pf-total-label">Total value</div>
                  <div className="pf-total-row">
                    {!shared ? (
                      <button
                        className="pf-eye icon-btn"
                        type="button"
                        aria-pressed={stealth}
                        aria-label={stealthLabel}
                        title={stealthLabel}
                        onClick={toggleStealth}
                      >
                        <Icon name={stealth ? "eye" : "eyeOff"} />
                      </button>
                    ) : null}
                    <span className="pf-total">{money.formatMoney(summary.value || 0)}</span>
                    <span className={"pf-total-delta" + (todayChange < 0 ? " is-down" : "")}>
                      {flatToday ? null : <Tri up={todayChange > 0} />}
                      <span>
                        {money.formatMoney(Math.abs(todayChange))} ({formatPercent(Math.abs(todayPct), 2)}) today
                      </span>
                    </span>
                  </div>
                </div>
                {!shared ? (
                  <>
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
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <div className="pf-body">
          <div className="app-container">
            {shared ? (
              <div className="shared-banner">
                <div>
                  <div className="shared-banner-title">
                    {stealth ? "Shared portfolio · money amounts hidden" : "Shared portfolio · read-only"}
                  </div>
                  <div className="shared-banner-sub">
                    {stealth
                      ? "The owner turned on privacy for this link. Charts and percentages stay visible; dollar amounts are masked."
                      : "You are viewing a read-only copy. The owner's transactions and settings can't be changed from here."}
                  </div>
                </div>
                <Link className="btn btn-secondary btn-sm" to="/portfolio">
                  Open your portfolio
                </Link>
              </div>
            ) : null}

            {status === "loading" ? (
              <div className="pf-card">
                <p className="pf-empty">
                  {shared ? "Loading portfolio…" : "Loading your portfolio…"}
                </p>
              </div>
            ) : null}

            {status === "error" ? (
              <div className="pf-card">
                <p className="pf-empty" role="alert">{error}</p>
              </div>
            ) : null}

            {status === "ready" ? (
              <>
                <KpiRow kpis={kpis} />

                <div className="pf-stack">
                  {positions.length === 0 ? (
                    <article className="pf-card">
                      <div className="pf-card-head">
                        <div className="pf-card-title-row">
                          <h2 className="pf-card-title">
                            {shared ? "No holdings" : "No holdings yet"}
                          </h2>
                        </div>
                      </div>
                      {shared ? (
                        <p className="pf-empty">This portfolio has no holdings yet.</p>
                      ) : (
                        <>
                          <p className="pf-empty">
                            Add your first trade to see portfolio value, profit, monthly returns
                            and holdings performance. Record the exact shares and price you paid,
                            or import a spreadsheet from your broker.
                          </p>
                          <div className="pf-foot">
                            <button
                              className="card-link"
                              type="button"
                              onClick={() => {
                                setAddKind("BUY");
                                setAddOpen(true);
                              }}
                            >
                              <span>
                                Add transaction <span aria-hidden="true">→</span>
                              </span>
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
                        benchmarkLabel={benchmarkLabel}
                        insight={insight}
                        onDetails={() => setDrawer("value")}
                        onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-value.csv", drawerCsv("value"))}
                        onSelectBenchmark={() => setBenchOpen(true)}
                      />

                      <PerformanceCard
                        points={visiblePerf}
                        range={perfRange}
                        onRange={setPerfRange}
                        costBasis={summary.cost_basis}
                        benchmarkLabel={benchmarkLabel}
                        compare={compare}
                        onCompare={() => setCompare((value) => !value)}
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
                        onDetails={() => setDrawer("dyn")}
                        onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-monthly-returns.csv", drawerCsv("dyn"))}
                      />

                      <HoldingsCard
                        holdings={holdings}
                        range={holdingsRange}
                        onRange={setHoldingsRange}
                        view={view}
                        onView={setView}
                        onDetails={() => setDrawer("holdings")}
                        onCsv={shared && stealth ? undefined : () => downloadCsv("portfolio-holdings.csv", drawerCsv("holdings"))}
                      />
                    </>
                  )}

                  <article className="pf-card pf-tx-card" aria-label="Transactions">
                    <div className="pf-card-head">
                      <div className="pf-card-title-row">
                        <h2 className="pf-card-title">Transactions</h2>
                      </div>
                    </div>
                    {ledger.length === 0 && splits.length === 0 ? (
                      <div className="pf-empty">No trades recorded yet.</div>
                    ) : (
                      <div className="table-wrap pf-tx-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Symbol</th>
                              <th>Type</th>
                              <th>Amount</th>
                              {!shared ? <th><span className="sr-only">Actions</span></th> : null}
                            </tr>
                          </thead>
                          <tbody>
                            {ledger.map((tx) => (
                              <tr key={tx.id}>
                                <td>{tx.trade_date}</td>
                                <td><TickerLink symbol={tx.symbol} /></td>
                                <td><span className="tx-type">{tx.kind}</span></td>
                                <td>{money.formatMoney(tx.amount)}</td>
                                {!shared ? (
                                  <td style={{ textAlign: "right" }}>
                                    <button className="tx-remove" type="button" onClick={() => handleDelete(tx.id)}>
                                      Remove
                                    </button>
                                  </td>
                                ) : null}
                              </tr>
                            ))}
                            {splits.map((split) => (
                              <tr key={`split-${split.id}`}>
                                <td>{split.effective_date}</td>
                                <td><TickerLink symbol={split.symbol} /></td>
                                <td><span className="tx-type">SPLIT</span></td>
                                <td>{split.numerator}:{split.denominator}</td>
                                {!shared ? (
                                  <td style={{ textAlign: "right" }}>
                                    <button className="tx-remove" type="button" onClick={() => handleDeleteSplit(split.id)}>
                                      Remove
                                    </button>
                                  </td>
                                ) : null}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="share-note">
                      Buy and sell amounts are derived from shares × price; dividends record the cash amount.
                    </p>
                  </article>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </main>
      <AppFooter />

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
            defaultHideMoney={stealth}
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
