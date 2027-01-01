import { render, screen, fireEvent, within } from "@testing-library/react";
import Landing from "./Landing.tsx";

const mockNavigate = vi.fn();
const mockUseAuth = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("../auth/AuthProvider.jsx", async () => {
  const actual = await vi.importActual("../auth/AuthProvider.jsx");
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  };
});

vi.mock("../design/PublicHeader.jsx", () => ({
  default: () => <div data-testid="landing-header" />,
}));

vi.mock("./components/DataSection.tsx", () => ({
  default: () => <div data-testid="data-section" />,
}));

vi.mock("./components/FAQ.tsx", () => ({
  default: () => <div data-testid="faq" />,
}));

vi.mock("./components/LandingFooter.tsx", () => ({
  default: () => <div data-testid="footer" />,
}));

function heroSection() {
  return within(document.getElementById("hero"));
}

function pricingSection() {
  return within(document.getElementById("pricing"));
}

describe("Landing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
    });
  });

  test("signed out keeps the Try it out!, Sign up, and Get started actions", () => {
    render(<Landing />);

    const hero = heroSection();
    expect(hero.queryByText(/go to dashboard/i)).not.toBeInTheDocument();

    fireEvent.click(hero.getByRole("button", { name: "Try it out!" }));
    expect(mockNavigate).toHaveBeenNthCalledWith(1, "/overview");

    fireEvent.click(hero.getByRole("button", { name: "Sign up" }));
    expect(mockNavigate).toHaveBeenNthCalledWith(2, "/login");

    const pricing = pricingSection();
    fireEvent.click(pricing.getByRole("button", { name: /get started/i }));
    expect(mockNavigate).toHaveBeenNthCalledWith(3, "/login");
  });

  test("signed in hero shows a single Go to Dashboard button", () => {
    mockUseAuth.mockReturnValue({
      user: { username: "test", email: "test@gmail.com" },
      loading: false,
    });

    render(<Landing />);

    const hero = heroSection();
    expect(hero.queryByText(/try it out/i)).not.toBeInTheDocument();
    expect(hero.queryByText(/sign up/i)).not.toBeInTheDocument();

    const dashboardButtons = hero.getAllByRole("button", { name: "Go to Dashboard" });
    expect(dashboardButtons).toHaveLength(1);

    fireEvent.click(dashboardButtons[0]);

    expect(mockNavigate).toHaveBeenCalledWith("/overview");
  });

  test("signed in pricing card shows Go to Dashboard and navigates to overview", () => {
    mockUseAuth.mockReturnValue({
      user: { username: "test", email: "test@gmail.com" },
      loading: false,
    });

    render(<Landing />);

    const pricing = pricingSection();
    expect(pricing.queryByText(/get started/i)).not.toBeInTheDocument();

    fireEvent.click(pricing.getByRole("button", { name: "Go to Dashboard" }));

    expect(mockNavigate).toHaveBeenCalledWith("/overview");
  });

  test("loading shows no signed-in or signed-out auth CTAs", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    render(<Landing />);

    expect(screen.queryByText(/try it out/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/get started/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/go to dashboard/i)).not.toBeInTheDocument();
    expect(screen.getByText("Free forever")).toBeInTheDocument();
  });
});
