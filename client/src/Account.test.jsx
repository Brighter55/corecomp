import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Account from "./Account.jsx";
import { authenticatedClient } from "./helpers/api.js";

const state = vi.hoisted(() => ({
  auth: { user: null, setUser: vi.fn() },
}));

vi.mock("./auth/AuthProvider.jsx", () => ({
  useAuth: () => state.auth,
}));

vi.mock("./helpers/api.js", () => ({
  authenticatedClient: vi.fn(),
}));

vi.mock("./design/AppHeader.jsx", () => ({
  default: () => <header data-testid="app-header" />,
}));

vi.mock("./design/AppFooter.jsx", () => ({
  default: () => <footer data-testid="app-footer" />,
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderAccount() {
  return render(
    <MemoryRouter initialEntries={["/account"]}>
      <Routes>
        <Route path="*" element={<><Account /><LocationProbe /></>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.auth = { user: { username: "ada", email: "ada@example.com" }, setUser: vi.fn() };
  authenticatedClient.mockReset();
});

describe("Account", () => {
  test("signed-in user sees their profile rows", () => {
    renderAccount();

    expect(screen.getByTestId("app-header")).toBeInTheDocument();
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Account" })).toBeInTheDocument();
    expect(screen.getByText("Signed in as ada")).toBeInTheDocument();

    const rows = Array.from(document.querySelectorAll(".account-row")).map((row) =>
      Array.from(row.children).map((cell) => cell.textContent),
    );
    expect(rows).toEqual([
      ["Username", "ada"],
      ["Email", "ada@example.com"],
      ["Account", "Free — signed in with Google"],
      ["Sign Out", "Sign Out"],
    ]);
  });

  test("Sign Out ends the session and returns to login", async () => {
    const user = userEvent.setup();
    authenticatedClient.mockResolvedValue({ ok: true, json: async () => ({}) });
    renderAccount();

    const row = screen.getByText("Sign Out", { selector: ".account-label" }).closest(".account-row");
    await user.click(within(row).getByRole("button", { name: "Sign Out" }));

    expect(authenticatedClient).toHaveBeenCalledWith({ endpoint: "/accounts/sign-out" });
    expect(state.auth.setUser).toHaveBeenCalledWith(null);
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/login"));
  });

  test("a guest fallback shows sign-in options", () => {
    state.auth = { user: null, setUser: vi.fn() };
    renderAccount();

    expect(screen.getByRole("heading", { level: 2, name: "You’re browsing as a guest" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Create Account" })).toHaveAttribute("href", "/login?mode=signup");
  });
});
