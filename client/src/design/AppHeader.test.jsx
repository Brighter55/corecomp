import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";
import AppHeader from "./AppHeader.jsx";
import { ToastProvider } from "./Toast.jsx";
import { authenticatedClient } from "../helpers/api.js";

const state = vi.hoisted(() => ({
  auth: { user: null, loading: false, setUser: vi.fn() },
}));

vi.mock("../auth/AuthProvider.jsx", () => ({
  useAuth: () => state.auth,
}));

vi.mock("../helpers/api.js", () => ({
  authenticatedClient: vi.fn(),
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderHeader(initial = "/overview") {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <ToastProvider>
        <Routes>
          <Route path="*" element={<><AppHeader /><LocationProbe /></>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.auth = { user: null, loading: false, setUser: vi.fn() };
  authenticatedClient.mockReset();
});

describe("AppHeader", () => {
  test("signed-out visitor gets a Sign In link and no account controls", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: "CoreComp home" })).toHaveAttribute("href", "/overview");
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("button", { name: "Sign Out" })).not.toBeInTheDocument();
  });

  test("the Features menu opens, marks the current page, closes on Escape and refocuses its trigger", async () => {
    const user = userEvent.setup();
    renderHeader("/overview");

    const trigger = screen.getByRole("button", { name: "Features" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = document.getElementById("cc-features-panel");
    expect(within(menu).getByRole("link", { name: /Overview/ })).toHaveAttribute("aria-current", "page");
    expect(within(menu).getByRole("link", { name: /Dip Finder/ })).toHaveAttribute("href", "/dip");

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  test("the mobile sheet opens from the toggle, closes on Escape and returns focus", async () => {
    const user = userEvent.setup();
    renderHeader();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    const sheet = document.getElementById("cc-mobile-sheet");
    expect(sheet).toHaveAttribute("hidden");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Close menu");
    expect(sheet).not.toHaveAttribute("hidden");
    expect(within(sheet).getByRole("link", { name: /Portfolio/ })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(sheet).toHaveAttribute("hidden");
    expect(toggle).toHaveFocus();
  });

  test("signed-in user sees the account link and Sign Out ends the session", async () => {
    const user = userEvent.setup();
    state.auth = { user: { username: "ada", email: "ada@example.com" }, loading: false, setUser: vi.fn() };
    authenticatedClient.mockResolvedValue({ ok: true, json: async () => ({}) });
    renderHeader();

    const account = screen.getByRole("link", { name: /Account, signed in as ada/ });
    expect(account).toHaveAttribute("href", "/account");
    expect(account).toHaveTextContent("A");

    await user.click(screen.getByRole("button", { name: "Sign Out" }));

    expect(authenticatedClient).toHaveBeenCalledWith({ endpoint: "/accounts/sign-out" });
    expect(state.auth.setUser).toHaveBeenCalledWith(null);
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/login"));
    expect(await screen.findByRole("status")).toHaveTextContent("Signed out.");
  });
});

describe("HeaderSearch", () => {
  test("shows live suggestions and opens the selected symbol report", async () => {
    const user = userEvent.setup();
    authenticatedClient.mockResolvedValue({
      ok: true,
      json: async () => [{ symbol: "IBM", name: "International Business Machines" }],
    });
    renderHeader("/overview");

    await user.type(screen.getByRole("combobox", { name: "Search markets" }), "ibm");
    const option = await screen.findByRole("option", { name: /IBM/ });
    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/pages/symbol-search",
      payload: { symbol: "ibm" },
    });

    expect(option).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByTestId("location")).toHaveTextContent("/overview/IBM");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  test("submits the typed ticker when no suggestion is selected", async () => {
    const user = userEvent.setup();
    authenticatedClient.mockResolvedValue({ ok: true, json: async () => [] });
    renderHeader("/overview");

    const input = screen.getByRole("combobox", { name: "Search markets" });
    await user.type(input, "aapl{Enter}");
    expect(screen.getByTestId("location")).toHaveTextContent("/overview/AAPL");
  });

  test("explains a quota rejection in the suggestions panel", async () => {
    const user = userEvent.setup();
    authenticatedClient.mockResolvedValue({ ok: false, json: async () => ({ detail: "quota_exceeded" }) });
    renderHeader("/overview");

    await user.type(screen.getByRole("combobox", { name: "Search markets" }), "ibm");
    expect(await screen.findByText("Free search limit reached — sign in to continue.")).toBeInTheDocument();
  });
});
