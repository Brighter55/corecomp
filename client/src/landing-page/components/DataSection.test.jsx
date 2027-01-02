import DataSection from "./DataSection.tsx";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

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

vi.mock("../../helpers/api.js", () => ({
  authenticatedClient: vi.fn(() =>
    Promise.resolve({ ok: true, json: async () => [] }),
  ),
}));

function renderSection() {
  return render(
    <MemoryRouter>
      <DataSection />
    </MemoryRouter>,
  );
}

function slides(container) {
  return Array.from(container.querySelectorAll(".carousel-slide"));
}

function carouselStatus(container) {
  return container.querySelector(".feature-carousel > .sr-only[role='status']");
}

describe("DataSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("renders the section heading and the four-slide carousel", () => {
    const { container } = renderSection();

    expect(screen.getByRole("heading", { name: "Everything you need to read a company" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "CoreComp features" })).toBeInTheDocument();
    expect(slides(container)).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Show slide 1: Charts and statements" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("renders heading, all category tabs, and the income panel by default", () => {
    renderSection();

    expect(screen.getByRole("tab", { name: /Income Statements/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Balance Sheets/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Cash Flow Statements/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Financial Metrics/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Price Data/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Net Income" })).toBeInTheDocument();
  });

  test("renders a real sample chart instead of the placeholder", () => {
    const { container } = renderSection();

    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
    // Default income tab shows the product's net income chart (graph title inside the tile).
    expect(screen.getByRole("heading", { name: "Net Income" })).toBeInTheDocument();
    // Sample company logo comes from the inline data via the StockHeader provider.
    expect(container.querySelector('img.ticker-logo[src*="/ticker/IBM"]')).toBeInTheDocument();
  });

  test("switches to the selected category when another tab is clicked", () => {
    renderSection();

    fireEvent.click(screen.getByRole("tab", { name: /Balance Sheets/i }));

    expect(screen.getByRole("tab", { name: /Balance Sheets/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Income Statements/i })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("heading", { name: "Total Assets" })).toBeInTheDocument();
  });

  test("shows a chart appropriate to each category tab", () => {
    renderSection();

    const expectedTileHeading = {
      "Balance Sheets": "Total Assets",
      "Cash Flow Statements": "Cash Flow Trifecta",
      "Financial Metrics": "Profit Margin Percentage",
      "Price Data": "Adjusted Monthly Pricing",
    };

    for (const [tabName, graphTitle] of Object.entries(expectedTileHeading)) {
      fireEvent.click(screen.getByRole("tab", { name: new RegExp(tabName, "i") }));
      expect(screen.getByRole("heading", { name: graphTitle })).toBeInTheDocument();
    }
  });

  test("navigates to /overview/:symbol when a search is submitted", () => {
    renderSection();

    const input = screen.getByRole("combobox", { name: /search any ticker/i });
    fireEvent.change(input, { target: { value: "AAPL" } });
    fireEvent.submit(input.closest("form"));

    expect(mockNavigate).toHaveBeenCalledWith("/overview/AAPL");
  });

  test("inactive slides are hidden, inert, and not current in the dots", () => {
    const { container } = renderSection();
    const allSlides = slides(container);

    expect(allSlides[0]).toHaveAttribute("aria-hidden", "false");
    expect(allSlides[0]).not.toHaveAttribute("inert");
    for (const slide of allSlides.slice(1)) {
      expect(slide).toHaveAttribute("aria-hidden", "true");
      expect(slide).toHaveAttribute("inert");
    }
    expect(carouselStatus(container)).toHaveTextContent("Slide 1 of 4: Charts and statements");
  });

  test("next and previous arrows move between slides", () => {
    const { container } = renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Next feature" }));

    expect(screen.getByRole("heading", { name: "Dip Finder" })).toBeInTheDocument();
    expect(slides(container)[1]).toHaveAttribute("aria-hidden", "false");
    expect(slides(container)[0]).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: "Show slide 2: Dip Finder" })).toHaveAttribute("aria-current", "true");
    expect(carouselStatus(container)).toHaveTextContent("Slide 2 of 4: Dip Finder");

    fireEvent.click(screen.getByRole("button", { name: "Previous feature" }));
    expect(screen.getByRole("heading", { name: "Net Income" })).toBeInTheDocument();
  });

  test("wraps from the first slide to the last when pressing previous", () => {
    const { container } = renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Previous feature" }));

    expect(screen.getByRole("heading", { name: "Earnings calendar" })).toBeInTheDocument();
    expect(carouselStatus(container)).toHaveTextContent("Slide 4 of 4: Earnings calendar");
  });

  test("dots jump directly to a slide", () => {
    renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Show slide 3: Portfolio tracking" }));

    expect(screen.getByRole("heading", { name: "Portfolio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show slide 3: Portfolio tracking" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByText("$2,162.50")).toBeInTheDocument();
  });

  test("keyboard arrows, Home, and End navigate while the viewport is focused", () => {
    const { container } = renderSection();
    const viewport = container.querySelector(".carousel-viewport");

    fireEvent.keyDown(viewport, { key: "ArrowRight" });
    expect(screen.getByRole("heading", { name: "Dip Finder" })).toBeInTheDocument();

    fireEvent.keyDown(viewport, { key: "End" });
    expect(screen.getByRole("heading", { name: "Earnings calendar" })).toBeInTheDocument();

    fireEvent.keyDown(viewport, { key: "ArrowLeft" });
    expect(screen.getByRole("heading", { name: "Portfolio" })).toBeInTheDocument();

    fireEvent.keyDown(viewport, { key: "Home" });
    expect(screen.getByRole("heading", { name: "Net Income" })).toBeInTheDocument();
  });

  test("landing sample charts do not expand when clicked", () => {
    const { container } = renderSection();

    expect(screen.queryByRole("button", { name: /Expand Net Income/i })).not.toBeInTheDocument();
    const slot = container.querySelector(".sym-chart-slot");
    expect(slot).toHaveClass("is-static");

    fireEvent.click(slot);

    expect(container.querySelector(".sym-chart-card")).not.toHaveClass("is-expanded");
    expect(screen.queryByRole("button", { name: "Close graph" })).not.toBeInTheDocument();
  });

  test("shows the sample mockups for Dip Finder, Portfolio, and Earnings calendar", () => {
    renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Show slide 2: Dip Finder" }));
    expect(screen.getByText("Watchlist screen")).toBeInTheDocument();
    expect(screen.getByText("4 tickers")).toBeInTheDocument();
    expect(screen.getByText("MSFT selected")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Variance versus moving average, by ticker" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show slide 3: Portfolio tracking" }));
    expect(screen.getByText("Demo account")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Portfolio value" })).toBeInTheDocument();
    expect(screen.getByText("$2,162.50")).toBeInTheDocument();
    expect(screen.getByText("+$562.50")).toBeInTheDocument();
    expect(screen.getByText("301.21%")).toBeInTheDocument();
    expect(screen.getByText("0.00%")).toBeInTheDocument();
    expect(screen.getAllByText("S&P 500 (SPY)").length).toBeGreaterThan(0);
    expect(
      screen.getByText("Portfolio is ahead of S&P 500 (SPY) by $312.50 (14.45%) over the selected period."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Portfolio value compared with S&P 500 (SPY) and invested cash" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show slide 4: Earnings calendar" }));
    expect(screen.getByText("Dec 28 – Jan 1")).toBeInTheDocument();
    expect(screen.getAllByText("Before open").length).toBeGreaterThan(0);
    expect(screen.getAllByText("After close").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Time TBD").length).toBeGreaterThan(0);
    expect(screen.getAllByText("No earnings")).toHaveLength(2);
  });
});
