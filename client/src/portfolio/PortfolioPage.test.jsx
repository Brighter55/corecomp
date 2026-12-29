import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import PortfolioPage from "./PortfolioPage.jsx";
import { authenticatedClient, authenticatedClientUpload } from "../helpers/api.js";

vi.mock("recharts", async () => {
  const actual = await vi.importActual("recharts");
  const React = await vi.importActual("react");
  return {
    ...actual,
    ResponsiveContainer: ({ children }) =>
      React.cloneElement(children, { width: 800, height: 400 }),
  };
});

vi.mock("../headers/product-header/ProductHeader.jsx", () => ({
  default: () => <div data-testid="product-header" />,
}));

async function openAddMenu(item) {
  await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));
  await userEvent.click(screen.getByRole("menuitem", { name: item }));
}

async function openShareDialog() {
  await userEvent.click(
    screen.getByRole("button", { name: "More portfolio actions" }),
  );
  await userEvent.click(
    screen.getByRole("menuitem", { name: /Share portfolio/ }),
  );
}

vi.mock("../helpers/api.js", () => ({
  authenticatedClient: vi.fn(),
  authenticatedClientUpload: vi.fn(),
}));

const LEDGER = [
  {
    id: 1,
    symbol: "AAPL",
    trade_date: "2024-01-02",
    kind: "BUY",
    amount: "1000.0000",
    shares: null,
    price: null,
  },
];

const ANALYSIS = {
  window: { start: "2024-01-02", end: "2025-01-02" },
  benchmark: "SPY",
  positions: [
    {
      symbol: "AAPL",
      units: 10,
      price: 120,
      market_value: 1200,
      cost_basis: 1000,
      return_pct: 20,
      period_returns: { all: 20, "1y": 20, "1d": 1 },
      first_date: "2024-01-02",
      shares_typed: null,
      split_factor: null,
    },
  ],
  summary: {
    value: 1200,
    invested: 1000,
    cost_basis: 900,
    dividends: 0,
    profit: 200,
    return_pct: 20,
    benchmark_value: 1100,
    benchmark_profit: 100,
    benchmark_return_pct: 10,
    forward_income: 48.5,
    forward_yield_pct: 4.0417,
    dividend_growth_pct: 12,
  },
  series: {
    dates: ["2024-01-02", "2024-06-03", "2025-01-02"],
    value: [1000, 1100, 1200],
    invested: [1000, 1000, 1000],
    dividends: [0, 0, 0],
    benchmark_value: [1000, 1050, 1100],
    benchmark_dividends: [0, 0, 0],
  },
};

function respond(overrides = {}) {
  authenticatedClient.mockImplementation((call) => {
    const { endpoint } = call;
    if (endpoint === "/portfolio/transactions") {
      return Promise.resolve({
        ok: true,
        json: async () => overrides.ledger ?? LEDGER,
      });
    }
    if (endpoint === "/portfolio/splits") {
      return Promise.resolve({
        ok: true,
        json: async () => overrides.splits ?? [],
      });
    }
    if (endpoint.startsWith("/portfolio/analysis")) {
      return Promise.resolve({
        ok: true,
        json: async () => overrides.analysis ?? ANALYSIS,
      });
    }
    if (endpoint === "/portfolio/share") {
      if (call.payload) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () =>
            overrides.share ?? {
              token: "share-token",
              hide_money: Boolean(call.payload.hide_money),
            },
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () =>
          overrides.shareLink ?? { token: null, hide_money: false },
      });
    }
    if (endpoint.startsWith("/portfolio/shared/")) {
      return Promise.resolve({
        ok: (overrides.sharedStatus ?? 200) === 200,
        status: overrides.sharedStatus ?? 200,
        json: async () =>
          overrides.shared ?? {
            ...ANALYSIS,
            transactions: LEDGER,
            splits: [],
            hide_money: false,
          },
      });
    }
    return Promise.resolve({ ok: true, json: async () => ({}) });
  });
}

const PREVIEW = {
  rows: [{}, {}, {}],
  counts: { BUY: 2, SELL: 1, DIVIDEND: 0, DTAX: 0, REC: 0, SPL: 1 },
  skipped: 4,
  unresolved_splits: [{ symbol: "OLD", trade_date: "2023-01-05", shares: 5 }],
  positions: { ACME: 13.75, SPLT: 20 },
};

describe("PortfolioPage", () => {
  beforeEach(() => {
    localStorage.clear();
    authenticatedClient.mockReset();
    authenticatedClientUpload.mockReset();
    respond();
  });

  test("renders the headline value and the four cards", async () => {
    render(<PortfolioPage />);

    expect(await screen.findByText("Portfolio")).toBeInTheDocument();
    expect(screen.getAllByText("$1,200.00").length).toBeGreaterThan(0);
    expect(await screen.findByText("Portfolio value")).toBeInTheDocument();
    expect(screen.getByText("Portfolio performance")).toBeInTheDocument();
    expect(screen.getByText("Dynamics of portfolio returns")).toBeInTheDocument();
    expect(screen.getByText("Holdings performance")).toBeInTheDocument();
    expect(screen.getByText("Transactions")).toBeInTheDocument();
  });

  test("hides money amounts when stealth mode is toggled and restores them", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    const toggle = screen.getByRole("button", { name: "Hide money amounts" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByText("$1,200.00").length).toBeGreaterThan(0);

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAccessibleName("Show money amounts");
    expect(toggle).toHaveAttribute("title", "Show money amounts");
    expect(screen.queryByText("$1,200.00")).not.toBeInTheDocument();
    expect(screen.getAllByText("$••••••").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        "Portfolio is ahead of S&P 500 (SPY) by $•••••• (4.17%) over the selected period.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("$•••••• cost basis")).toBeInTheDocument();
    expect(screen.getAllByText("+$••••••").length).toBeGreaterThan(0);
    expect(screen.getAllByText("4.04%").length).toBeGreaterThan(0);
    expect(localStorage.getItem("corecomp-stealth")).toBe("1");

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAccessibleName("Hide money amounts");
    expect(screen.getAllByText("$1,200.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("$••••••")).not.toBeInTheDocument();
    expect(localStorage.getItem("corecomp-stealth")).toBe("0");
  });

  test("starts in stealth mode when the preference is stored", async () => {
    localStorage.setItem("corecomp-stealth", "1");

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    expect(screen.getByRole("button", { name: "Show money amounts" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByText("$1,200.00")).not.toBeInTheDocument();
    expect(screen.getAllByText("$••••••").length).toBeGreaterThan(0);
  });

  test("reports the benchmark gap over current value and the return on cost basis", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    // The 1y window starts at 2024-06-03, so the gap is 100 - 50 = 50 over
    // the 1,200 current value, and the 100 profit is over the 900 cost basis.
    expect(
      screen.getByText(
        "Portfolio is ahead of S&P 500 (SPY) by $50.00 (4.17%) over the selected period.",
      ),
    ).toBeInTheDocument();

    const perfCard = screen.getByText("Portfolio performance").closest("article");
    expect(within(perfCard).getByText("+$100.00 (▲ 11.11%)")).toBeInTheDocument();
  });

  test("shows a dash instead of a return when there is no cost basis", async () => {
    respond({
      analysis: {
        ...ANALYSIS,
        summary: { ...ANALYSIS.summary, cost_basis: 0 },
      },
    });

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    const perfCard = screen.getByText("Portfolio performance").closest("article");
    expect(within(perfCard).getByText("+$100.00 (—)")).toBeInTheDocument();
  });

  test("shows the cost basis and the forward income estimate", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    const valueCard = screen.getByRole("article", { name: "Value" });
    expect(within(valueCard).getByText(/\$900\.00 cost basis/)).toBeInTheDocument();
    expect(within(valueCard).queryByText(/invested/)).not.toBeInTheDocument();

    const incomeCard = screen.getByRole("article", { name: "Passive income" });
    expect(within(incomeCard).getByText("4.04%")).toBeInTheDocument();
    expect(within(incomeCard).getByText("12%")).toBeInTheDocument();
    expect(within(incomeCard).getByText("$48.50")).toBeInTheDocument();
    expect(within(incomeCard).getByText(/est\. annually/)).toBeInTheDocument();
  });

  test("shows the empty state when the ledger has no positions", async () => {
    respond({
      ledger: [],
      analysis: {
        ...ANALYSIS,
        positions: [],
        summary: {
          ...ANALYSIS.summary,
          value: 0,
          invested: 0,
          cost_basis: 0,
          profit: 0,
          forward_income: 0,
          forward_yield_pct: null,
          dividend_growth_pct: null,
        },
        series: {
          dates: [],
          value: [],
          invested: [],
          dividends: [],
          benchmark_value: [],
          benchmark_dividends: [],
        },
      },
    });

    render(<PortfolioPage />);

    expect(await screen.findByText("No holdings yet")).toBeInTheDocument();
  });

  test("opens the add transaction dialog", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await openAddMenu(/New trade/);

    expect(
      await screen.findByRole("heading", { name: "Add a transaction" }),
    ).toBeInTheDocument();
  });

  test("opens the benchmark picker", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await userEvent.click(screen.getAllByRole("button", { name: "Select" })[0]);

    expect(
      await screen.findByRole("heading", { name: "Choose a benchmark" }),
    ).toBeInTheDocument();
  });

  test("derives the trade amount from shares times price", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await openAddMenu(/New trade/);
    const dialog = screen
      .getByRole("heading", { name: "Add a transaction" })
      .closest("dialog");

    await userEvent.type(within(dialog).getByLabelText("Symbol"), "aapl");
    await userEvent.type(within(dialog).getByLabelText("Shares"), "10");
    await userEvent.type(within(dialog).getByLabelText("Price"), "121.50");

    expect(within(dialog).getByLabelText(/derived/i)).toHaveValue("1215.00");

    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(
        authenticatedClient.mock.calls.some(
          ([call]) => call.endpoint === "/portfolio/transactions" && call.payload,
        ),
      ).toBe(true),
    );
    const [{ payload }] = authenticatedClient.mock.calls.find(
      ([call]) => call.endpoint === "/portfolio/transactions" && call.payload,
    );
    expect(payload).toMatchObject({
      symbol: "AAPL",
      kind: "BUY",
      amount: "1215.00",
      shares: "10",
      price: "121.5",
    });
  });

  test("the split dialog posts the new-to-old ratio", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await openAddMenu(/New split/);
    const dialog = screen
      .getByRole("heading", { name: "Add a split" })
      .closest("dialog");

    await userEvent.type(within(dialog).getByLabelText("Symbol"), "aapl");
    await userEvent.type(within(dialog).getByLabelText("New shares"), "10");
    await userEvent.type(within(dialog).getByLabelText("Old shares"), "1");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save split" }));

    await waitFor(() =>
      expect(
        authenticatedClient.mock.calls.some(
          ([call]) => call.endpoint === "/portfolio/splits" && call.payload,
        ),
      ).toBe(true),
    );
    const [{ payload }] = authenticatedClient.mock.calls.find(
      ([call]) => call.endpoint === "/portfolio/splits" && call.payload,
    );
    expect(payload).toEqual({
      symbol: "AAPL",
      effective_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      numerator: 10,
      denominator: 1,
    });
  });

  test("import previews with a dry run and then confirms with a real one", async () => {
    authenticatedClientUpload
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => PREVIEW })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ...PREVIEW, imported: 3 }),
      });

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await openAddMenu(/Import a spreadsheet/);
    const dialog = screen
      .getByRole("heading", { name: "Import activity" })
      .closest("dialog");
    const file = new File(["Activity Date,Instrument"], "activity.csv", {
      type: "text/csv",
    });

    await userEvent.upload(within(dialog).getByLabelText("Activity CSV"), file);

    expect(await within(dialog).findByText("3 ledger rows.")).toBeInTheDocument();
    expect(within(dialog).getByText("BUY 2 · SELL 1 · SPL 1")).toBeInTheDocument();
    expect(within(dialog).getByText("4 skipped.")).toBeInTheDocument();
    expect(within(dialog).getByText("OLD on 2023-01-05")).toBeInTheDocument();
    expect(within(dialog).getByText("ACME 13.75 units")).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Confirm import" }),
    );

    await waitFor(() => expect(authenticatedClientUpload).toHaveBeenCalledTimes(2));
    const [previewCall, importCall] = authenticatedClientUpload.mock.calls.map(
      ([call]) => call,
    );
    expect(previewCall.endpoint).toBe("/portfolio/import");
    expect(previewCall.formData.get("dry_run")).toBe("true");
    expect(previewCall.formData.get("file")).toBe(file);
    expect(importCall.formData.get("file")).toBe(file);
    expect(importCall.formData.get("dry_run")).toBe("false");
  });

  test("opens the share dialog and copies the share link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await openShareDialog();

    expect(
      await screen.findByRole("heading", { name: "Share portfolio" }),
    ).toBeInTheDocument();
    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/portfolio/share",
    });
    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/portfolio/share",
      payload: { hide_money: false },
    });

    const input = screen.getByLabelText("Portfolio link");
    const url = `${window.location.origin}/portfolio/share/share-token`;
    await waitFor(() => expect(input).toHaveValue(url));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(url));
    expect(
      screen.getByText("Portfolio link copied to clipboard."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  test("creates a hidden share link when stealth mode is on", async () => {
    localStorage.setItem("corecomp-stealth", "1");

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await openShareDialog();

    await waitFor(() =>
      expect(authenticatedClient).toHaveBeenCalledWith({
        endpoint: "/portfolio/share",
        payload: { hide_money: true },
      }),
    );
    const input = screen.getByLabelText("Portfolio link");
    const url = `${window.location.origin}/portfolio/share/share-token`;
    await waitFor(() => expect(input).toHaveValue(url));
    expect(
      screen.getByRole("switch", { name: "Hide money amounts" }),
    ).toHaveAttribute("aria-checked", "true");
  });

  test("toggling owner stealth does not touch the shared link", async () => {
    render(<PortfolioPage />);
    await screen.findByText("Portfolio");

    await userEvent.click(
      screen.getByRole("button", { name: "Hide money amounts" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Show money amounts" }),
    );

    expect(
      authenticatedClient.mock.calls.some(
        ([call]) => call.endpoint === "/portfolio/share",
      ),
    ).toBe(false);
  });

  test("share dialog loads an existing link setting separately from owner stealth", async () => {
    localStorage.setItem("corecomp-stealth", "1");
    respond({
      shareLink: { token: "share-token", hide_money: false },
    });

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");
    await openShareDialog();

    const input = screen.getByLabelText("Portfolio link");
    const url = `${window.location.origin}/portfolio/share/share-token`;
    await waitFor(() => expect(input).toHaveValue(url));
    expect(
      screen.getByRole("switch", { name: "Hide money amounts" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(
      authenticatedClient.mock.calls.some(
        ([call]) => call.endpoint === "/portfolio/share" && call.payload,
      ),
    ).toBe(false);
  });

  test("share dialog saves the toggle only when Save is clicked", async () => {
    respond({
      shareLink: { token: "share-token", hide_money: false },
    });

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");
    await openShareDialog();

    const input = screen.getByLabelText("Portfolio link");
    const url = `${window.location.origin}/portfolio/share/share-token`;
    await waitFor(() => expect(input).toHaveValue(url));

    const shareSwitch = screen.getByRole("switch", { name: "Hide money amounts" });
    const save = screen.getByRole("button", { name: "Save" });
    expect(shareSwitch).toHaveAttribute("aria-checked", "false");
    expect(save).toBeDisabled();

    await userEvent.click(shareSwitch);

    expect(shareSwitch).toHaveAttribute("aria-checked", "true");
    expect(save).toBeEnabled();
    expect(
      authenticatedClient.mock.calls.some(
        ([call]) => call.endpoint === "/portfolio/share" && call.payload,
      ),
    ).toBe(false);

    await userEvent.click(save);

    await waitFor(() =>
      expect(authenticatedClient).toHaveBeenCalledWith({
        endpoint: "/portfolio/share",
        payload: { hide_money: true },
      }),
    );
    expect(await screen.findByText("Share settings saved.")).toBeInTheDocument();
    expect(save).toBeDisabled();
  });

  test("copy link is disabled while the toggle has unsaved changes and returns after Save", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    respond({
      shareLink: { token: "share-token", hide_money: false },
    });

    render(<PortfolioPage />);
    await screen.findByText("Portfolio");
    await openShareDialog();

    const input = screen.getByLabelText("Portfolio link");
    const url = `${window.location.origin}/portfolio/share/share-token`;
    await waitFor(() => expect(input).toHaveValue(url));

    const shareSwitch = screen.getByRole("switch", { name: "Hide money amounts" });
    const copy = screen.getByRole("button", { name: "Copy link" });
    expect(copy).toBeEnabled();

    await userEvent.click(shareSwitch);

    expect(copy).toBeDisabled();
    expect(copy).toHaveAttribute(
      "title",
      "Save your changes before copying the link",
    );
    expect(
      authenticatedClient.mock.calls.some(
        ([call]) => call.endpoint === "/portfolio/share" && call.payload,
      ),
    ).toBe(false);

    await userEvent.click(shareSwitch);
    expect(copy).toBeEnabled();

    await userEvent.click(shareSwitch);
    expect(copy).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(authenticatedClient).toHaveBeenCalledWith({
        endpoint: "/portfolio/share",
        payload: { hide_money: true },
      }),
    );
    expect(copy).toBeEnabled();

    await userEvent.click(copy);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(url));
  });

  test("a shared view is read-only and hides money when the link was hidden", async () => {
    respond({
      shared: {
        ...ANALYSIS,
        transactions: LEDGER,
        splits: [],
        hide_money: true,
      },
    });

    render(<PortfolioPage sharedToken="abc-token" />);
    await screen.findByText("Portfolio");

    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/portfolio/shared/abc-token?benchmark=SPY",
    });
    expect(screen.getByText("Shared portfolio")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add to portfolio" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "More portfolio actions" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /money amounts/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("$1,200.00")).not.toBeInTheDocument();
    expect(screen.getAllByText("$••••••").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "$••••••" })).toBeInTheDocument();
  });

  test("a shared view shows money when the link was not hidden", async () => {
    render(<PortfolioPage sharedToken="abc-token" />);
    await screen.findByText("Portfolio");

    expect(screen.getAllByText("$1,200.00").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add to portfolio" }),
    ).not.toBeInTheDocument();
  });

  test("reports an unavailable shared link", async () => {
    respond({ sharedStatus: 404 });

    render(<PortfolioPage sharedToken="missing-token" />);

    expect(
      await screen.findByText("This portfolio link is not available."),
    ).toBeInTheDocument();
  });

  test("lists a split beside the ledger and removes it", async () => {
    respond({
      splits: [
        {
          id: 7,
          symbol: "SPLT",
          effective_date: "2024-01-20",
          numerator: 10,
          denominator: 1,
        },
      ],
    });

    render(<PortfolioPage />);

    const ratio = await screen.findByText("10:1");
    const row = ratio.closest("tr");
    expect(within(row).getByText("SPLIT")).toBeInTheDocument();
    expect(within(row).getByText("SPLT")).toBeInTheDocument();

    await userEvent.click(within(row).getByRole("button", { name: "Remove" }));

    await waitFor(() =>
      expect(authenticatedClient).toHaveBeenCalledWith({
        endpoint: "/portfolio/splits/delete",
        payload: { id: 7 },
      }),
    );
  });
});
