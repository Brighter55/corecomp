import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronLeft } from "lucide-react";
import AppHeader from "../design/AppHeader.jsx";
import AppFooter from "../design/AppFooter.jsx";
import { Button, Monogram } from "../design/primitives.jsx";
import { SegmentedControl } from "../design/primitives.jsx";
import { cx } from "../design/utils.js";
import { authenticatedClientWithRetry } from "../helpers/api.js";
import { formatToUnits, hasStatementContent } from "../helpers/GraphsHelper.js";
import { companyLogoUrl } from "../shared/companyLogoUrl.js";
import { StockHeaderProvider } from "./StockHeaderContext.jsx";
import {
  CapitalExpendituresGraph,
  CashFlowTrifectaGraph,
  CashVsDebtGraph,
  CashflowFromFinancingGraph,
  CashflowFromInvestmentGraph,
  ChangeInInventoryGraph,
  CostOfRevenueGraph,
  CurrentRatioGraph,
  DebtEquityRatioGraph,
  DepreciationAndAmortizationGraph,
  DividendPayoutCommonStockGraph,
  DividendsPayoutGraph,
  EPSGraph,
  EbitdaGraph,
  FreeCashflowGraph,
  GrossProfitGraph,
  MarketCapGraph,
  NetIncomeGraph,
  NetIncomeVsOcfGraph,
  OperatingCashflowGraph,
  PBRatioGraph,
  PERatioGraph,
  PFCFRatioGraph,
  PSRatioGraph,
  PricingGraph,
  ProfitMarginGraph,
  REarningsVsCStockGraph,
  ROEGraph,
  ResearchAndDevelopmentGraph,
  ReturnOnAssetsGraph,
  SharesOutstandingGraph,
  TotalAssetsGraph,
  TotalRevenueGraph,
} from "./index.js";
import "./symbol.css";

function HeroLogo({ symbol, logoUrl }: { symbol: string; logoUrl: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (logoUrl && failedUrl !== logoUrl) {
    return (
      <img
        className="sym-logo"
        src={logoUrl}
        alt={`${symbol} logo`}
        onError={() => setFailedUrl(logoUrl)}
      />
    );
  }
  return <Monogram symbol={symbol} size="lg" />;
}

type Period = "annually" | "quarterly";
type ReportValue = string | number | null | undefined;
type ReportRow = Record<string, ReportValue>;
type StatementData = {
  annualReports?: ReportRow[];
  quarterlyReports?: ReportRow[];
};
type StatementState = StatementData | [] | null;
type CompositeGraph = "ROEPercentage" | "ROAPercentage" | "PERatio" | "MarketCap" | "PBRatio" | "PSRatio" | "PFCFRatio";

type HeroState = {
  name?: string;
  price?: string | number;
} | null;

type InfoState = Record<string, string | number | null | undefined> | null;

// "plain" is the default and unchanged: missing -> "--", zero -> "0", else raw.
// "currency" abbreviates the statement-sized figures to T/B/M, and "count" uses
// the same tiers without a currency symbol for share counts. Only the rows tagged
// in `sections` opt in -- ratios, per-share values, prices, percentages and dates
// must stay verbatim.
type ValueFormat = "plain" | "currency" | "count";
type InfoRow = { label: string; value: ReportValue; format?: ValueFormat };
type InfoSection = { title: string; rows: InfoRow[] };

function isMissing(value: string | number | null | undefined) {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    String(value).trim().toLowerCase() === "none"
  );
}

// "plain" is the default and unchanged: missing -> "--", zero -> "0", else raw.
// "currency" abbreviates the statement-sized figures below to T/B/M, and "count"
// uses the same tiers without a currency symbol for share counts.
function formatValue(value: string | number | null | undefined, format: ValueFormat = "plain") {
  if (isMissing(value)) {
    return "--";
  }
  if (format === "plain") {
    if (value === 0) {
      return "0";
    }
    return value;
  }
  return formatToUnits(value, { prefix: format === "currency" ? "$" : "" });
}

function SymbolOverviewPage() {
  const navigate = useNavigate();
  const { symbol } = useParams();
  const [routeSymbol, setRouteSymbol] = useState("");
  const [period, setPeriod] = useState<Period>("annually");
  const [fetchVersion, setFetchVersion] = useState(0);

  const [pricingStatement, setPricingStatement] = useState<StatementState>(null);
  const [dividendsStatement, setDividendsStatement] = useState<StatementState>(null);
  const [earningsStatement, setEarningsStatement] = useState<StatementState>(null);
  const [incomeStatement, setIncomeStatement] = useState<StatementState>(null);
  const [cashFlowStatement, setCashFlowStatement] = useState<StatementState>(null);
  const [balanceSheetStatement, setBalanceSheetStatement] = useState<StatementState>(null);
  const [roeStatement, setRoeStatement] = useState<StatementState>(null);
  const [roaStatement, setRoaStatement] = useState<StatementState>(null);
  const [peStatement, setPeStatement] = useState<StatementState>(null);
  const [pbStatement, setPbStatement] = useState<StatementState>(null);
  const [psStatement, setPsStatement] = useState<StatementState>(null);
  const [pfcfStatement, setPfcfStatement] = useState<StatementState>(null);
  const [marketCapStatement, setMarketCapStatement] = useState<StatementState>(null);

  const [heroData, setHeroData] = useState<HeroState>(null);
  const [infoData, setInfoData] = useState<InfoState>(null);

  const decodedSymbol = useMemo(() => {
    if (!symbol) {
      return "";
    }
    try {
      return decodeURIComponent(symbol);
    } catch {
      return symbol;
    }
  }, [symbol]);

  useEffect(() => {
    setRouteSymbol(decodedSymbol.trim());
    setFetchVersion((version) => version + 1);
  }, [decodedSymbol]);

  useEffect(() => {
    if (!routeSymbol) {
      setPricingStatement(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/pricing", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setPricingStatement([]);
        return;
      }
      const data = await response.json();
      setPricingStatement(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setDividendsStatement(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/dividends", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setDividendsStatement([]);
        return;
      }
      const data = await response.json();
      setDividendsStatement(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setEarningsStatement(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/earnings", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setEarningsStatement([]);
        return;
      }
      const data = await response.json();
      setEarningsStatement(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setIncomeStatement(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/income-statement", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setIncomeStatement([]);
        return;
      }
      const data = await response.json();
      setIncomeStatement(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setCashFlowStatement(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/cash-flow", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setCashFlowStatement([]);
        return;
      }
      const data = await response.json();
      setCashFlowStatement(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setBalanceSheetStatement(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/balance-sheet", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setBalanceSheetStatement([]);
        return;
      }
      const data = await response.json();
      setBalanceSheetStatement(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  const fetchComposite = (
    graph: CompositeGraph,
    setState: (value: StatementState) => void
  ) => {
    if (!routeSymbol) {
      setState(null);
      return () => {};
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/composite", { symbol: routeSymbol, graph }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setState([]);
        return;
      }
      const data = await response.json();
      setState(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  };

  useEffect(() => {
    return fetchComposite("ROEPercentage", setRoeStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    return fetchComposite("ROAPercentage", setRoaStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    return fetchComposite("PERatio", setPeStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    return fetchComposite("PBRatio", setPbStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    return fetchComposite("PSRatio", setPsStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    return fetchComposite("PFCFRatio", setPfcfStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    return fetchComposite("MarketCap", setMarketCapStatement);
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setHeroData(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/current-price", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setHeroData(null);
        return;
      }
      const data = await response.json();
      setHeroData(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  useEffect(() => {
    if (!routeSymbol) {
      setInfoData(null);
      return;
    }
    let isActive = true;
    const fetchData = async () => {
      const response = await authenticatedClientWithRetry("/pages/info", { symbol: routeSymbol }, () => isActive, navigate, setRouteSymbol);
      if (!isActive) {
        return;
      }
      if (response.status === 204) {
        setInfoData(null);
        return;
      }
      const data = await response.json();
      setInfoData(data);
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [routeSymbol, fetchVersion]);

  const logoUrl = companyLogoUrl(routeSymbol, 450);

  const aboutRows = [
    { label: "Sector", value: infoData?.sector },
    { label: "Industry", value: infoData?.industry },
    { label: "Country", value: infoData?.country },
    { label: "Exchange", value: infoData?.exchange },
    { label: "Fiscal Year End", value: infoData?.fiscalYearEnd },
  ];

  const sections: InfoSection[] = [
    {
      title: "Valuation",
      rows: [
        { label: "Market Cap", value: infoData?.marketCapitalization, format: "currency" },
        { label: "Shares Outstanding", value: infoData?.sharesOutstanding, format: "count" },
        { label: "PE Ratio", value: infoData?.peRatio },
        { label: "Price To Sales Ratio TTM", value: infoData?.priceToSalesRatioTtm },
        { label: "Price To Book Ratio", value: infoData?.priceToBookRatio },
        { label: "EV To Revenue", value: infoData?.evToRevenue },
        { label: "EV To EBITDA", value: infoData?.evToEbitda },
      ],
    },
    {
      title: "Price and Moving Average",
      rows: [
        { label: "52 Week High", value: infoData?.fiftyTwoWeekHigh },
        { label: "52 Week Low", value: infoData?.fiftyTwoWeekLow },
        { label: "50 Day Moving Average", value: infoData?.fiftyDayMovingAverage },
        { label: "200 Day Moving Average", value: infoData?.twoHundredDayMovingAverage },
      ],
    },
    {
      title: "Profitability",
      rows: [
        { label: "EBITDA", value: infoData?.ebitda, format: "currency" },
        { label: "Diluted EPS TTM", value: infoData?.dilutedEpsTtm },
        { label: "Profit Margin", value: infoData?.profitMargin },
        { label: "Operating Margin TTM", value: infoData?.operatingMarginTtm },
        { label: "Return On Assets TTM", value: infoData?.returnOnAssetsTtm },
        { label: "Return On Equity TTM", value: infoData?.returnOnEquityTtm },
      ],
    },
    {
      title: "Growth",
      rows: [
        { label: "Quarterly Earnings Growth YoY", value: infoData?.quarterlyEarningsGrowthYoy },
        { label: "Quarterly Revenue Growth YoY", value: infoData?.quarterlyRevenueGrowthYoy },
      ],
    },
    {
      title: "Profit",
      rows: [
        { label: "Revenue TTM", value: infoData?.revenueTtm, format: "currency" },
        { label: "Gross Profit TTM", value: infoData?.grossProfitTtm, format: "currency" },
        { label: "Revenue Per Share TTM", value: infoData?.revenuePerShareTtm },
      ],
    },
    {
      title: "Dividends",
      rows: [
        { label: "Dividend Per Share", value: infoData?.dividendPerShare },
        { label: "Dividend Yield", value: infoData?.dividendYield },
        { label: "Dividend Date", value: infoData?.dividendDate },
        { label: "Ex Dividend Date", value: infoData?.exDividendDate },
      ],
    },
  ];

  // Drop rows/tiles whose value is missing (e.g. the whole Dividends section for
  // non-dividend payers), instead of showing "--" or the literal "None".
  const visibleAboutRows = aboutRows.filter((row) => !isMissing(row.value));
  const visibleSections = sections
    .map((section) => ({ ...section, rows: section.rows.filter((row) => !isMissing(row.value)) }))
    .filter((section) => section.rows.length > 0);

  // Render an accordion section only when at least one of its graphs has content
  // (or is still loading). Sections whose data came back empty (e.g. a 204 for
  // dividends) are hidden instead of showing "No data" placeholders.
  const pricingHasGraphs =
    hasStatementContent(pricingStatement, period, null) ||
    hasStatementContent(marketCapStatement, period, "marketCap");
  const earningsHasGraphs = hasStatementContent(earningsStatement, period, "reportedEPS", "earnings");
  const incomeHasGraphs = [
    "totalRevenue",
    "netIncome",
    "grossProfit",
    "costOfRevenue",
    "researchAndDevelopment",
    "ebitda",
  ].some((key) => hasStatementContent(incomeStatement, period, key));
  const cashFlowHasGraphs =
    [
      "operatingCashflow",
      "capitalExpenditures",
      "freeCashFlow",
      "cashflowFromInvestment",
      "cashflowFromFinancing",
      "depreciationDepletionAndAmortization",
      "dividendPayoutCommonStock",
      "changeInInventory",
    ].some((key) => hasStatementContent(cashFlowStatement, period, key)) ||
    hasStatementContent(cashFlowStatement, period, null, "statement");
  const balanceSheetHasGraphs =
    hasStatementContent(balanceSheetStatement, period, "commonStockSharesOutstanding") ||
    hasStatementContent(balanceSheetStatement, period, null, "statement");
  const dividendsHasGraphs = hasStatementContent(dividendsStatement, period, "amount", "dividends");
  const profitabilityHasGraphs =
    hasStatementContent(roeStatement, period, "ROEPercentage") ||
    hasStatementContent(roaStatement, period, "ROAPercentage") ||
    hasStatementContent(incomeStatement, period, "profitMarginPercent");
  const priceRatiosHasGraphs =
    hasStatementContent(peStatement, period, "PERatio") ||
    hasStatementContent(pbStatement, period, "PBRatio") ||
    hasStatementContent(psStatement, period, "PSRatio") ||
    hasStatementContent(pfcfStatement, period, "PFCFRatio");
  const otherRatiosHasGraphs =
    hasStatementContent(balanceSheetStatement, period, "CurrentRatio") ||
    hasStatementContent(balanceSheetStatement, period, "DebtEquityRatio");


type ReportSection = {
  id: string;
  title: string;
  short: string;
  hasGraphs: boolean;
  charts: number;
  body: ReactNode;
};

  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set(["income"]));

  const reportDefs: ReportSection[] = [
    {
      id: "pricing",
      title: "Pricing",
      short: "Pricing",
      hasGraphs: pricingHasGraphs,
      charts: 2,
      body: (
        <>
          <PricingGraph statement={pricingStatement} period={period} />
          <MarketCapGraph statement={marketCapStatement} period={period} />
        </>
      ),
    },
    {
      id: "earnings",
      title: "Earnings History",
      short: "Earnings",
      hasGraphs: earningsHasGraphs,
      charts: 1,
      body: <EPSGraph statement={earningsStatement} period={period} />,
    },
    {
      id: "income",
      title: "Income Statement",
      short: "Income",
      hasGraphs: incomeHasGraphs,
      charts: 6,
      body: (
        <>
          <TotalRevenueGraph statement={incomeStatement} period={period} />
          <NetIncomeGraph statement={incomeStatement} period={period} />
          <GrossProfitGraph statement={incomeStatement} period={period} />
          <CostOfRevenueGraph statement={incomeStatement} period={period} />
          <ResearchAndDevelopmentGraph statement={incomeStatement} period={period} />
          <EbitdaGraph statement={incomeStatement} period={period} />
        </>
      ),
    },
    {
      id: "cash-flow",
      title: "Cash Flow Statement",
      short: "Cash Flow",
      hasGraphs: cashFlowHasGraphs,
      charts: 10,
      body: (
        <>
          <OperatingCashflowGraph statement={cashFlowStatement} period={period} />
          <CapitalExpendituresGraph statement={cashFlowStatement} period={period} />
          <FreeCashflowGraph statement={cashFlowStatement} period={period} />
          <CashflowFromInvestmentGraph statement={cashFlowStatement} period={period} />
          <CashflowFromFinancingGraph statement={cashFlowStatement} period={period} />
          <CashFlowTrifectaGraph statement={cashFlowStatement} period={period} />
          <DepreciationAndAmortizationGraph statement={cashFlowStatement} period={period} />
          <DividendPayoutCommonStockGraph statement={cashFlowStatement} period={period} />
          <ChangeInInventoryGraph statement={cashFlowStatement} period={period} />
          <NetIncomeVsOcfGraph statement={cashFlowStatement} period={period} />
        </>
      ),
    },
    {
      id: "balance-sheet",
      title: "Balance Sheet",
      short: "Balance Sheet",
      hasGraphs: balanceSheetHasGraphs,
      charts: 4,
      body: (
        <>
          <TotalAssetsGraph statement={balanceSheetStatement} period={period} />
          <SharesOutstandingGraph statement={balanceSheetStatement} period={period} />
          <CashVsDebtGraph statement={balanceSheetStatement} period={period} />
          <REarningsVsCStockGraph statement={balanceSheetStatement} period={period} />
        </>
      ),
    },
    {
      id: "dividends",
      title: "Dividends",
      short: "Dividends",
      hasGraphs: dividendsHasGraphs,
      charts: 1,
      body: <DividendsPayoutGraph statement={dividendsStatement} period={period} />,
    },
    {
      id: "profitability-ratios",
      title: "Profitability Ratios",
      short: "Profitability",
      hasGraphs: profitabilityHasGraphs,
      charts: 3,
      body: (
        <>
          <ROEGraph statement={roeStatement} period={period} />
          <ReturnOnAssetsGraph statement={roaStatement} period={period} />
          <ProfitMarginGraph statement={incomeStatement} period={period} />
        </>
      ),
    },
    {
      id: "price-ratios",
      title: "Price Ratios",
      short: "Price Ratios",
      hasGraphs: priceRatiosHasGraphs,
      charts: 4,
      body: (
        <>
          <PERatioGraph statement={peStatement} period={period} />
          <PBRatioGraph statement={pbStatement} period={period} />
          <PSRatioGraph statement={psStatement} period={period} />
          <PFCFRatioGraph statement={pfcfStatement} period={period} />
        </>
      ),
    },
    {
      id: "other-ratios",
      title: "Other Ratios",
      short: "Other Ratios",
      hasGraphs: otherRatiosHasGraphs,
      charts: 2,
      body: (
        <>
          <CurrentRatioGraph statement={balanceSheetStatement} period={period} />
          <DebtEquityRatioGraph statement={balanceSheetStatement} period={period} />
        </>
      ),
    },
  ];

  const reportSections = reportDefs.filter((section) => section.hasGraphs);
  const allOpen = reportSections.length > 0 && reportSections.every((section) => openSections.has(section.id));

  function toggleSection(id: string) {
    setOpenSections((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openSection(id: string) {
    setOpenSections((previous) => {
      if (previous.has(id)) return previous;
      const next = new Set(previous);
      next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setOpenSections(allOpen ? new Set() : new Set(reportSections.map((section) => section.id)));
  }

  const displaySymbol = routeSymbol.toUpperCase() || "NO SYMBOL";

  return (
    <>
      <AppHeader />
      <main id="main" className="app-main">
        <section className="masthead sym-hero">
          <div className="app-container">
            <Link className="sym-back" to="/overview">
              <ChevronLeft className="od-icon" aria-hidden="true" />
              Back
            </Link>
            <div className="sym-hero-row">
              <div className="sym-hero-id">
                <HeroLogo symbol={displaySymbol} logoUrl={logoUrl} />
                <div style={{ minWidth: 0 }}>
                  <h1 className="sym-ticker">{displaySymbol}</h1>
                  <p className="sym-name">{heroData?.name ?? "Loading company name..."}</p>
                  <p className="sym-exchange">{infoData?.exchange ?? ""}</p>
                </div>
              </div>
              <div className="sym-quote">
                <span className="sym-price">
                  {formatValue(heroData?.price)} <small>USD</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="sym-body">
          <div className="app-container">
            <div className="sym-block">
              <h2 className="sym-block-title">About</h2>
              <p className="sym-block-sub">Who the company is and how it reports.</p>
              <div className="facts-strip">
                {visibleAboutRows.map((row) => (
                  <div key={row.label}>
                    <span className="fact-label">{row.label}</span>
                    <span className="fact-value">{formatValue(row.value)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="sym-block">
              <h2 className="sym-block-title">Key figures</h2>
              <p className="sym-block-sub">Valuation, price trend, profitability, growth and dividends at a glance.</p>
              <div className="facts-grid">
                {visibleSections.map((section) => (
                  <div key={section.title} className="fact-card">
                    <p className="fact-card-title">{section.title}</p>
                    {section.rows.map((row) => (
                      <div key={row.label} className="fact-row">
                        <span className="fact-label">{row.label}</span>
                        <span className="fact-value">{formatValue(row.value, row.format)}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {reportSections.length > 0 && (
              <>
                <div className="sym-toolbar">
                  <nav className="sym-index" aria-label="Report sections">
                    {reportSections.map((section) => (
                      <a key={section.id} href={`#${section.id}`} onClick={() => openSection(section.id)}>
                        {section.short}
                      </a>
                    ))}
                  </nav>
                  <div className="sym-toolbar-controls">
                    <SegmentedControl
                      label="Reporting period"
                      value={period}
                      onChange={(value: string) => setPeriod(value as Period)}
                      options={[
                        { value: "annually", label: "Annual" },
                        { value: "quarterly", label: "Quarterly" },
                      ]}
                    />
                    <Button variant="secondary" size="sm" onClick={toggleAll}>
                      {allOpen ? "Collapse all" : "Expand all"}
                    </Button>
                  </div>
                </div>

                <div>
                  {reportSections.map((section) => {
                    const isOpen = openSections.has(section.id);
                    return (
                      <section key={section.id} id={section.id} className={cx("acc", isOpen && "is-open")}>
                        <div className="acc-head">
                          <h3 className="acc-title">
                            {section.title}
                            <span className="acc-count">
                              {section.charts} {section.charts === 1 ? "chart" : "charts"}
                            </span>
                          </h3>
                          <button
                            className="acc-toggle"
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`body-${section.id}`}
                            aria-label={`${isOpen ? "Hide" : "View"} ${section.title}`}
                            onClick={() => toggleSection(section.id)}
                          >
                            <span>{isOpen ? "Hide" : "View"}</span>
                            <ChevronDown className="od-icon" aria-hidden="true" />
                          </button>
                        </div>
                        {isOpen ? (
                          <div className="acc-body" id={`body-${section.id}`}>
                            <StockHeaderProvider symbol={routeSymbol} logoUrl={logoUrl}>
                              <div className="sym-grid">{section.body}</div>
                            </StockHeaderProvider>
                          </div>
                        ) : null}
                      </section>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
      <AppFooter />
    </>
  );
}

export default SymbolOverviewPage;
