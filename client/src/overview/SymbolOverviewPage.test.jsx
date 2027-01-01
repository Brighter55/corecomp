import SymbolOverviewPage from "./SymbolOverviewPage.tsx";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { authenticatedClientWithRetry } from "../helpers/api.js";

vi.mock("recharts", async () => {
  const actual = await vi.importActual("recharts");
  return { ...actual, ResponsiveContainer: () => <div /> };
});

vi.mock("../helpers/api.js", async () => {
  const actual = await vi.importActual("../helpers/api.js");
  return {
    ...actual,
    authenticatedClientWithRetry: vi.fn(),
  };
});

vi.mock("../design/AppHeader.jsx", () => ({
  default: () => <div data-testid="product-header">Product Header</div>,
}));

const standardReport = {
  fiscalDateEnding: "2023-12-31",
  totalRevenue: "100",
  netIncome: "10",
  grossProfit: "50",
  costOfRevenue: "50",
  researchAndDevelopment: "5",
  ebitda: "15",
  operatingCashflow: "20",
  capitalExpenditures: "5",
  freeCashFlow: "15",
  cashflowFromInvestment: "-10",
  cashflowFromFinancing: "5",
  depreciationDepletionAndAmortization: "4",
  dividendPayoutCommonStock: "1",
  changeInInventory: "2",
  commonStockSharesOutstanding: "1000",
  totalAssets: "200",
  totalShareholderEquity: "120",
  totalLiabilities: "80",
  cashAndCashEquivalentsAtCarryingValue: "30",
  shortLongTermDebtTotal: "40",
  retainedEarnings: "90",
  commonStock: "30",
  currentRatio: "1.5",
  DebtEquityRatio: "0.8",
  profitMarginPercent: "0.1",
};

const compositeMetric = {
  ROEPercentage: "ROEPercentage",
  ROAPercentage: "ROAPercentage",
  PERatio: "PERatio",
  PBRatio: "PBRatio",
  PSRatio: "PSRatio",
  PFCFRatio: "PFCFRatio",
  MarketCap: "marketCap",
};

function mockApi(dividendsResponse, infoResponse = { sector: "Technology", industry: "Consumer Electronics" }) {
  authenticatedClientWithRetry.mockImplementation(async (endpoint, payload) => {
    if (endpoint === "/pages/dividends") return dividendsResponse;
    if (endpoint === "/pages/pricing") return { status: 200, json: async () => [{ date: "2024-01-01", adjustedClose: "190" }] };
    if (endpoint === "/pages/earnings") return { status: 200, json: async () => ({ annualEarnings: [{ fiscalDateEnding: "2023-12-31", reportedEPS: "5" }], quarterlyEarnings: [] }) };
    if (endpoint === "/pages/income-statement" || endpoint === "/pages/cash-flow" || endpoint === "/pages/balance-sheet") {
      return { status: 200, json: async () => ({ annualReports: [standardReport], quarterlyReports: [] }) };
    }
    if (endpoint === "/pages/composite") {
      const metric = compositeMetric[payload?.graph] ?? "marketCap";
      return { status: 200, json: async () => ({ annualReports: [{ fiscalDateEnding: "2023-12-31", [metric]: "10" }], quarterlyReports: [] }) };
    }
    if (endpoint === "/pages/current-price") return { status: 200, json: async () => ({ name: "Apple Inc.", price: "190" }) };
    if (endpoint === "/pages/info") return { status: 200, json: async () => infoResponse };
    return { status: 200, json: async () => ({}) };
  });
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/overview/AAPL"]}>
      <Routes>
        <Route path="/overview/:symbol" element={<SymbolOverviewPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("SymbolOverviewPage", () => {
  beforeEach(() => vi.clearAllMocks());

  test("hides the Dividends accordion when the dividends endpoint returns 204", async () => {
    mockApi({ status: 204 });

    renderPage();

    // The Dividends section renders (with a loading skeleton) at first, then is
    // removed once the 204 resolves — wait for it to disappear.
    await waitFor(() => expect(screen.queryByRole("button", { name: "View Dividends" })).not.toBeInTheDocument());

    // A section with data is still rendered (the Income Statement starts open).
    expect(await screen.findByRole("button", { name: "Hide Income Statement" })).toBeInTheDocument();
  }, 20000);

  test("shows the Dividends accordion with a graph when dividends returns data", async () => {
    mockApi({ status: 200, json: async () => ({ data: [{ ex_dividend_date: "2024-01-01", amount: "1.2" }] }) });

    renderPage();

    // The Dividends item is closed by default (only "income" is open), so its
    // graph only mounts after the toggle is clicked.
    fireEvent.click(await screen.findByRole("button", { name: "View Dividends" }));

    // "Dividend Payouts" is the graph's card title — only rendered once the
    // statement resolves with usable data, so this confirms the section isn't hidden.
    expect(await screen.findByText("Dividend Payouts")).toBeInTheDocument();
  }, 20000);

  test("abbreviates oversized facts but leaves ratios and prices verbatim", async () => {
    mockApi(
      { status: 204 },
      {
        sector: "Technology",
        marketCapitalization: "4200000000000",
        sharesOutstanding: "15000000000",
        revenueTtm: "3900000000000",
        peRatio: "30.5",
      }
    );

    renderPage();

    // Market cap is the reported bug: it used to print 4200000000000 in full in
    // this strip, and as "$4200.00B" on the charts.
    expect(await screen.findByText("$4.20T")).toBeInTheDocument();
    expect(screen.queryByText("$4200.00B")).not.toBeInTheDocument();

    // Revenue TTM is money too.
    expect(screen.getByText("$3.90T")).toBeInTheDocument();

    // Shares outstanding is a share count, not money: abbreviated, but no "$".
    expect(screen.getByText("15.00B")).toBeInTheDocument();
    expect(screen.queryByText("$15.00B")).not.toBeInTheDocument();

    // Ratios must not be abbreviated or currency-prefixed.
    expect(screen.getByText("30.5")).toBeInTheDocument();
  }, 20000);

  test("opens the Income Statement by default and toggles sections", async () => {
    mockApi({ status: 204 });
    renderPage();

    const incomeToggle = await screen.findByRole("button", { name: "Hide Income Statement" });
    expect(incomeToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: "Revenue" })).toBeInTheDocument();
    // Chart cards show the company logo, not the symbol chip.
    expect(
      document.querySelector('.sym-chart-card img.ticker-logo[src*="/ticker/AAPL"]'),
    ).toBeInTheDocument();
    // A closed section is not mounted.
    expect(screen.queryByRole("heading", { name: "Adjusted Monthly Pricing" })).not.toBeInTheDocument();

    fireEvent.click(incomeToggle);
    expect(screen.getByRole("button", { name: "View Income Statement" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("heading", { name: "Revenue" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View Pricing" }));
    expect(screen.getByRole("button", { name: "Hide Pricing" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: "Adjusted Monthly Pricing" })).toBeInTheDocument();
  }, 20000);

  test("Expand all opens every section and Collapse all closes them", async () => {
    mockApi({ status: 204 });
    renderPage();

    const expandAll = await screen.findByRole("button", { name: "Expand all" });
    fireEvent.click(expandAll);

    expect(screen.getByRole("button", { name: "Collapse all" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Pricing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Income Statement" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(screen.getByRole("button", { name: "Expand all" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View Income Statement" })).toBeInTheDocument();
  }, 20000);

  test("the section index opens a closed section", async () => {
    mockApi({ status: 204 });
    renderPage();

    const index = await screen.findByRole("navigation", { name: "Report sections" });
    fireEvent.click(within(index).getByRole("link", { name: "Pricing" }));

    expect(screen.getByRole("button", { name: "Hide Pricing" })).toBeInTheDocument();
  }, 20000);

  test("switching to Quarterly updates the period control and the charts", async () => {
    mockApi({ status: 204 });
    renderPage();

    const annual = await screen.findByRole("button", { name: "Annual" });
    const quarterly = screen.getByRole("button", { name: "Quarterly" });
    expect(annual).toHaveAttribute("aria-pressed", "true");
    expect(quarterly).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(quarterly);

    expect(quarterly).toHaveAttribute("aria-pressed", "true");
    expect(annual).toHaveAttribute("aria-pressed", "false");
  }, 20000);

  test("chart explanations open in a popover and close on Escape", async () => {
    mockApi({ status: 204 });
    renderPage();

    await screen.findByRole("heading", { name: "Revenue" });
    fireEvent.click(screen.getAllByRole("button", { name: "Show explanation" })[0]);

    const dialog = screen.getByRole("dialog", { name: "Show explanation" });
    expect(within(dialog).getByText("What is it?")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Show explanation" })).not.toBeInTheDocument();
  }, 20000);

  test("a chart expands to a focused overlay and Escape closes it", async () => {
    mockApi({ status: 204 });
    renderPage();

    await screen.findByRole("heading", { name: "Revenue" });
    fireEvent.click(screen.getByRole("button", { name: "Expand Revenue" }));

    const card = screen.getByRole("heading", { name: "Revenue" }).closest(".sym-chart-card");
    expect(card).toHaveClass("is-expanded");
    expect(screen.getByRole("button", { name: "Close graph" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(card).not.toHaveClass("is-expanded");
  }, 20000);

  test("a chart's time range select offers the reporting ranges and changes the view", async () => {
    mockApi({ status: 204 });
    renderPage();

    await screen.findByRole("heading", { name: "Revenue" });
    const range = screen.getByRole("combobox", { name: "Revenue time range" });
    expect(Array.from(range.options).map((option) => option.value)).toEqual(["YTD", "1Y", "5Y", "10Y", "all"]);

    fireEvent.change(range, { target: { value: "1Y" } });
    expect(range).toHaveValue("1Y");
  }, 20000);
});
