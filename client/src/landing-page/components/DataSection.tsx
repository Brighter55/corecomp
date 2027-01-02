import { useState } from "react";
import type { KeyboardEvent } from "react";
import { FileCheck2, FileText, LineChart, Percent, Scale, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import TickerSearch from "./TickerSearch.tsx";
import FeatureCarousel from "./FeatureCarousel.tsx";
import { DipFinderWindow, EarningsWindow, PortfolioWindow } from "./FeatureWindows.tsx";
import {
  NetIncomeGraph,
  TotalAssetsGraph,
  CashFlowTrifectaGraph,
  ProfitMarginGraph,
  PricingGraph,
} from "../../overview/index.js";
import { StockHeaderProvider } from "../../overview/StockHeaderContext.jsx";
import sampleData from "../sample-data/sampleData.json";

// Same real-company-logo source the /overview page uses (logo.dev).
const sampleLogoUrl = `https://img.logo.dev/ticker/${sampleData.symbol}?token=${import.meta.env.VITE_LOGO_DEV_PUBLISHABLE_KEY}&size=450`;

type CategoryKey = "income" | "balance-sheet" | "cash-flow" | "metrics" | "price";

type Category = {
  key: CategoryKey;
  title: string;
  short: string;
  subtitle: string;
  icon: LucideIcon;
};

const categories: Category[] = [
  { key: "income", title: "Income Statements", short: "Income", subtitle: "Revenue, expenses & profitability", icon: FileText },
  { key: "balance-sheet", title: "Balance Sheets", short: "Balance Sheet", subtitle: "Assets, liabilities & equity", icon: Scale },
  { key: "cash-flow", title: "Cash Flow Statements", short: "Cash Flow", subtitle: "Operating, investing & financing", icon: Wallet },
  { key: "metrics", title: "Financial Metrics", short: "Metrics", subtitle: "Ratios & key performance measures", icon: Percent },
  { key: "price", title: "Price Data", short: "Price", subtitle: "Market price history", icon: LineChart },
];

// Renders the product's real graph component for whichever category tab is
// active, fed by a locally-inlined sample statement (no backend call).
function ActiveCategoryChart({ category }: { category: CategoryKey }) {
  switch (category) {
    case "income":
      return <NetIncomeGraph statement={sampleData.income} period="annually" expandable={false} />;
    case "balance-sheet":
      return <TotalAssetsGraph statement={sampleData.balanceSheet} period="annually" expandable={false} />;
    case "cash-flow":
      return <CashFlowTrifectaGraph statement={sampleData.cashFlow} period="annually" expandable={false} />;
    case "metrics":
      return <ProfitMarginGraph statement={sampleData.metrics} period="annually" expandable={false} />;
    case "price":
      return <PricingGraph statement={sampleData.pricing} period="annually" expandable={false} />;
    default:
      return null;
  }
}

function StatementsDemo() {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("income");
  const activeIndex = categories.findIndex((category) => category.key === activeCategory);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % categories.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + categories.length) % categories.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = categories.length - 1;
    else return;
    event.preventDefault();
    const category = categories[next];
    setActiveCategory(category.key);
    document.getElementById(`data-tab-${category.key}`)?.focus();
  }

  return (
    <div className="demo-layout">
      <div
        className="cat-list od-rail"
        id="cat-list"
        role="tablist"
        aria-label="Statement categories"
        aria-orientation="vertical"
      >
        {categories.map((category, index) => {
          const IconComponent = category.icon;
          const isActive = activeCategory === category.key;
          return (
            <button
              key={category.key}
              className="cat-tab"
              type="button"
              role="tab"
              id={`data-tab-${category.key}`}
              aria-selected={isActive}
              aria-controls="data-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveCategory(category.key)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <IconComponent className="od-icon cat-tab-icon" aria-hidden="true" />
              <span className="cat-tab-text">
                <span className="cat-tab-title">
                  <span className="tab-long">{category.title}</span>
                  <span className="tab-short">{category.short}</span>
                </span>
                <span className="cat-tab-blurb">{category.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="app-window"
        id="data-panel"
        role="tabpanel"
        aria-labelledby={`data-tab-${activeCategory}`}
      >
        <div className="window-bar">
          <TickerSearch />
          <div className="window-meta">
            <span className="badge badge-warn">
              <span className="badge-dot" aria-hidden="true" />
              Sample data
            </span>
            <span className="window-range">{sampleData.symbol} · FY2021–FY2025</span>
            {activeCategory === "income" ? (
              <span className="badge badge-muted">
                <FileCheck2 className="od-icon icon-16" aria-hidden="true" />
                Source: SEC Filings
              </span>
            ) : null}
          </div>
        </div>
        <p className="ticker-hint">Type any ticker symbol and press Search to open its full report.</p>

        <div className="chart-card landing-chart-card" key={activeCategory}>
          <StockHeaderProvider symbol={sampleData.symbol} logoUrl={sampleLogoUrl}>
            <ActiveCategoryChart category={activeCategory} />
          </StockHeaderProvider>
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {categories[activeIndex]?.title} selected
        </p>
      </div>
    </div>
  );
}

const featureSlides = [
  { id: "charts", label: "Charts and statements", content: <StatementsDemo /> },
  { id: "dip", label: "Dip Finder", content: <DipFinderWindow /> },
  { id: "portfolio", label: "Portfolio tracking", content: <PortfolioWindow /> },
  { id: "earnings", label: "Earnings calendar", content: <EarningsWindow /> },
];

function DataSection() {
  return (
    <section className="data-stage" id="features" aria-labelledby="data-title">
      <div className="container">
        <div className="stage-head">
          <h2 className="stage-title" id="data-title">
            Everything you need to read a company
          </h2>
          <p className="stage-lead">
            Search the filings, spot the dips, track your portfolio, and never miss an earnings date
          </p>
        </div>

        <FeatureCarousel ariaLabel="CoreComp features" slides={featureSlides} />
      </div>
    </section>
  );
}

export default DataSection;
