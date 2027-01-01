import OverviewPage from "./OverviewPage.tsx";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { authenticatedClient } from "../helpers/api.js";

const { mockNavigate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../helpers/api.js", async () => {
  const actual = await vi.importActual("../helpers/api.js");
  return { ...actual, authenticatedClient: vi.fn() };
});

vi.mock("../design/AppHeader.jsx", () => ({
  default: () => <div data-testid="app-header" />,
}));

vi.mock("../design/AppFooter.jsx", () => ({
  default: () => <div data-testid="app-footer" />,
}));

// Ranked descending by percentChange, as the backend returns them.
const RANKED = [
  ["JNJ", 1.44], ["AMZN", 1.42], ["AAPL", 0.91], ["WMT", 0.9],
  ["XOM", 0.55], ["KO", 0.31], ["HD", 0.12], ["META", -0.18],
  ["GOOGL", -0.44], ["V", -0.76], ["UNH", -1.2], ["TSLA", -2.45],
];

const MOVERS = RANKED.map(([symbol, percentChange], index) => ({
  symbol,
  name: `${symbol} Holdings`,
  price: 100 + index,
  percentChange,
  volume: 1000000 + index,
  marketCap: 1000000000 + index,
  spark: [1, 2, 3, 4, 5, 6],
}));

function response(body, { ok = true, status = 200 } = {}) {
  return { ok, status, json: async () => body };
}

function mockApi({ movers = MOVERS, moversOk = true, search = [] } = {}) {
  authenticatedClient.mockImplementation(async ({ endpoint }) => {
    if (endpoint === "/pages/trending") {
      return moversOk
        ? response({ asOf: "2026-10-08", movers })
        : response({ error: "rate limit issue" }, { ok: false, status: 503 });
    }
    if (endpoint === "/pages/symbol-search") {
      return response(search);
    }
    throw new Error(`unexpected endpoint ${endpoint}`);
  });
}

function renderPage() {
  return render(
    <MemoryRouter>
      <OverviewPage />
    </MemoryRouter>
  );
}

/** Resolve the trending fetch and wait for the skeleton to clear. */
async function renderWithMovers(options) {
  mockApi(options);
  const result = renderPage();
  await waitFor(() =>
    expect(screen.queryByTestId("trending-loading")).not.toBeInTheDocument()
  );
  return result;
}

function renderedSymbols() {
  return MOVERS.filter((mover) => screen.queryByText(mover.symbol) !== null).map(
    (mover) => mover.symbol
  );
}

const prevButton = () => screen.getByRole("button", { name: "Scroll movers left" });
const nextButton = () => screen.getByRole("button", { name: "Scroll movers right" });

function makeRailScrollable(rail, { scrollWidth = 1000, clientWidth = 400 } = {}) {
  Object.defineProperty(rail, "scrollWidth", { configurable: true, value: scrollWidth });
  Object.defineProperty(rail, "clientWidth", { configurable: true, value: clientWidth });
  rail.scrollBy = vi.fn();
}

describe("OverviewPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi();
  });

  // --- page plumbing --------------------------------------------------------

  test("loads the hero and the movers section", async () => {
    await renderWithMovers();

    expect(screen.getByRole("heading", { level: 1, name: "CoreComp" })).toBeInTheDocument();
    expect(screen.getByText("An every core detail of a company app")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Today's movers" })).toBeInTheDocument();
    expect(screen.getByTestId("app-header")).toBeInTheDocument();
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
  });

  test("renders no section beyond Today's movers", async () => {
    await renderWithMovers();

    expect(screen.queryByRole("heading", { name: "Market News" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });

  test("the section title is not a link", async () => {
    await renderWithMovers();

    expect(screen.getByRole("heading", { name: "Today's movers" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Today's movers" })).not.toBeInTheDocument();
  });

  test("requests the trending endpoint once, as a POST with an empty payload", () => {
    renderPage();

    // Payload must be an object: authenticatedClient sends a GET without one,
    // and the view only accepts POST.
    expect(authenticatedClient).toHaveBeenCalledTimes(1);
    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/pages/trending",
      payload: {},
    });
  });

  // --- hero search ----------------------------------------------------------

  test("an empty search submit shows the validation message", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(screen.getByText("Enter a ticker symbol first, like IBM or AAPL.")).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("submitting a typed ticker opens the symbol overview", async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByRole("combobox", { name: "Search a ticker symbol" });
    await user.type(input, "aapl{Enter}");

    expect(mockNavigate).toHaveBeenCalledWith("/overview/AAPL");
  });

  test("typing shows live suggestions and picking one opens that symbol", async () => {
    const user = userEvent.setup();
    mockApi({ search: [{ symbol: "IBM", name: "International Business Machines" }] });
    renderPage();

    await user.type(screen.getByRole("combobox", { name: "Search a ticker symbol" }), "ibm");
    const option = await screen.findByRole("option", { name: /IBM/ });
    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/pages/symbol-search",
      payload: { symbol: "ibm" },
    });

    await user.click(option);
    expect(mockNavigate).toHaveBeenCalledWith("/overview/IBM");
  });

  // --- movers rail ----------------------------------------------------------

  test("shows a loading skeleton until the movers arrive", () => {
    authenticatedClient.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByTestId("trending-loading")).toBeInTheDocument();
    expect(screen.queryByText("JNJ")).not.toBeInTheDocument();
    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
  });

  test("renders every ranked mover as a card in the rail, in payload order", async () => {
    await renderWithMovers();

    expect(renderedSymbols()).toEqual(MOVERS.map((mover) => mover.symbol));
    const cards = document.querySelectorAll(".mover-card");
    expect(cards).toHaveLength(MOVERS.length);
  });

  test("clicking a mover card opens its symbol report", async () => {
    const user = userEvent.setup();
    await renderWithMovers();

    await user.click(screen.getByRole("button", { name: "Open JNJ, JNJ Holdings" }));

    expect(mockNavigate).toHaveBeenCalledWith("/overview/JNJ");
  });

  test("one sparkline per card, drawn from the payload's spark series", async () => {
    const { container } = await renderWithMovers();

    const sparklines = container.querySelectorAll(".mover-spark svg");
    expect(sparklines).toHaveLength(MOVERS.length);
    expect(sparklines[0].querySelector("path").getAttribute("d").split(/[ML]/).length).toBe(
      MOVERS[0].spark.length + 1
    );
  });

  test("formats the price, change, volume and market cap from the payload", async () => {
    await renderWithMovers();

    const card = screen.getByRole("button", { name: "Open JNJ, JNJ Holdings" });
    expect(within(card).getByText("+1.44%")).toHaveClass("badge-up");
    expect(within(card).getByText("$100.00")).toBeInTheDocument();
    expect(within(card).getByText(/Vol: 1\.00M/)).toHaveTextContent("Cap: $1.00B");
  });

  test("red badges mark negative movers", async () => {
    await renderWithMovers();

    const card = screen.getByRole("button", { name: "Open TSLA, TSLA Holdings" });
    expect(within(card).getByText("-2.45%")).toHaveClass("badge-down");
  });

  test("rounds the price to cents rather than leaking float precision", async () => {
    // Live prices arrive with full precision ("339.17999"). The mock fixtures
    // are all clean 2-decimal values, so only this case catches it.
    await renderWithMovers({
      movers: [{ ...MOVERS[0], price: 339.17999 }],
    });

    expect(screen.getByText("$339.18")).toBeInTheDocument();
    expect(screen.queryByText("$339.17999")).not.toBeInTheDocument();
  });

  test("the arrows scroll the rail by one card and disable at both ends", async () => {
    await renderWithMovers();
    const rail = document.getElementById("movers-rail");
    makeRailScrollable(rail);

    fireEvent.scroll(rail);
    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeEnabled();

    fireEvent.click(nextButton());
    expect(rail.scrollBy).toHaveBeenLastCalledWith({ left: 300, behavior: "smooth" });

    rail.scrollLeft = 600;
    fireEvent.scroll(rail);
    expect(nextButton()).toBeDisabled();
    expect(prevButton()).toBeEnabled();

    fireEvent.click(prevButton());
    expect(rail.scrollBy).toHaveBeenLastCalledWith({ left: -300, behavior: "smooth" });
  });

  test("a rail that already shows every card disables both arrows", async () => {
    await renderWithMovers();
    const rail = document.getElementById("movers-rail");
    makeRailScrollable(rail, { scrollWidth: 400, clientWidth: 400 });

    fireEvent.scroll(rail);

    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
  });

  test("scrolling the rail never refetches -- the whole list is already loaded", async () => {
    await renderWithMovers();
    const rail = document.getElementById("movers-rail");
    makeRailScrollable(rail);

    fireEvent.click(nextButton());
    fireEvent.click(nextButton());

    expect(authenticatedClient).toHaveBeenCalledTimes(1);
  });

  test("a failed request shows an error instead of redirecting to /login", async () => {
    mockApi({ moversOk: false });

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Movers are unavailable right now. Try again in a little while."
    );
    // A public page must never yank an anonymous visitor into the paywall.
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("an empty movers list hides the section rather than showing an empty rail", async () => {
    await renderWithMovers({ movers: [] });

    expect(screen.queryByRole("heading", { name: "Today's movers" })).not.toBeInTheDocument();
  });
});
