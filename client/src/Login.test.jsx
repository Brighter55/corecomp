import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Login from "./Login.jsx";
import { authenticatedClient } from "./helpers/api.js";

const state = vi.hoisted(() => ({
  auth: { user: null, loading: false, setUser: vi.fn() },
}));

vi.mock("./auth/AuthProvider.jsx", () => ({
  useAuth: () => state.auth,
}));

vi.mock("./helpers/api.js", () => ({
  authenticatedClient: vi.fn(),
}));

vi.mock("@react-oauth/google", () => ({
  GoogleLogin: ({ onSuccess, text, useOneTap }) => (
    <button
      type="button"
      data-text={text}
      data-onetap={useOneTap ? "true" : "false"}
      onClick={() => onSuccess({ credential: "google-credential" })}
    >
      Google
    </button>
  ),
}));

vi.mock("./design/PublicHeader.jsx", () => ({
  default: () => <header data-testid="public-header" />,
}));

vi.mock("./design/AppFooter.jsx", () => ({
  default: () => <footer data-testid="app-footer" />,
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderLogin(entry = "/login") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="*" element={<><Login /><LocationProbe /></>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.auth = { user: null, loading: false, setUser: vi.fn() };
  authenticatedClient.mockReset();
});

describe("Login", () => {
  test("signed-out visitor sees the Google sign-in card", () => {
    renderLogin();

    expect(screen.getByTestId("public-header")).toBeInTheDocument();
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Sign in to CoreComp" })).toBeInTheDocument();
    const google = screen.getByRole("button", { name: "Google" });
    expect(google).toHaveAttribute("data-text", "continue_with");
    expect(google).toHaveAttribute("data-onetap", "true");
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/login?mode=signup");
    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/tos");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy-policy");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("shows the quota message passed from the API client", () => {
    renderLogin({ pathname: "/login", state: { message: "You've used all 5 free searches for this month. Sign in to continue." } });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "You've used all 5 free searches for this month. Sign in to continue.",
    );
  });

  test("signup mode switches the copy and the Google button text", () => {
    renderLogin("/login?mode=signup");

    expect(screen.getByRole("heading", { level: 1, name: "Create your CoreComp account" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Google" })).toHaveAttribute("data-text", "signup_with");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  test("a successful Google sign-in posts the credential and opens the overview", async () => {
    const user = userEvent.setup();
    const profile = { username: "ada", email: "ada@example.com" };
    authenticatedClient.mockResolvedValue({ ok: true, json: async () => profile });
    renderLogin();

    await user.click(screen.getByRole("button", { name: "Google" }));

    expect(authenticatedClient).toHaveBeenCalledWith({
      endpoint: "/accounts/google-authentication",
      payload: { JWTToken: "google-credential" },
    });
    await waitFor(() => expect(state.auth.setUser).toHaveBeenCalledWith(profile));
    expect(screen.getByTestId("location")).toHaveTextContent("/overview");
  });

  test("a rejected Google sign-in explains the failure and stays on the page", async () => {
    const user = userEvent.setup();
    authenticatedClient.mockResolvedValue({ ok: false, json: async () => ({ detail: "nope" }) });
    renderLogin();

    await user.click(screen.getByRole("button", { name: "Google" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Google sign-in failed. Try again.");
    expect(state.auth.setUser).not.toHaveBeenCalled();
    expect(screen.getByTestId("location")).toHaveTextContent("/login");
  });

  test("signed-in visitor gets the continue, account and sign-out actions", async () => {
    const user = userEvent.setup();
    state.auth = { user: { username: "ada", email: "ada@example.com" }, loading: false, setUser: vi.fn() };
    authenticatedClient.mockResolvedValue({ ok: true, json: async () => ({}) });
    renderLogin();

    expect(screen.getByRole("heading", { level: 1, name: "You’re signed in" })).toBeInTheDocument();
    expect(screen.getByText("ada")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Google" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to CoreComp" })).toHaveAttribute("href", "/overview");
    expect(screen.getByRole("link", { name: "View account" })).toHaveAttribute("href", "/account");

    await user.click(screen.getByRole("button", { name: "Sign Out" }));

    expect(authenticatedClient).toHaveBeenCalledWith({ endpoint: "/accounts/sign-out" });
    expect(state.auth.setUser).toHaveBeenCalledWith(null);
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/login"));
  });
});
