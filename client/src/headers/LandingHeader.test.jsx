import { render, screen, fireEvent } from "@testing-library/react";
import LandingHeader from "./LandingHeader.tsx";

const mockNavigate = vi.fn();
const mockUseAuth = vi.fn();
const mockToggleTheme = vi.fn();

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

vi.mock("../theme/ThemeContext.jsx", async () => {
  const actual = await vi.importActual("../theme/ThemeContext.jsx");
  return {
    ...actual,
    useTheme: () => ({
      theme: "dark",
      toggleTheme: mockToggleTheme,
    }),
  };
});

describe("LandingHeader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
    });
  });

  test("signed out shows Sign in and Sign Up that navigate to login", () => {
    render(<LandingHeader />);

    expect(screen.queryByText(/go to dashboard/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(mockNavigate).toHaveBeenNthCalledWith(1, "/login");
    expect(mockNavigate).toHaveBeenNthCalledWith(2, "/login");
  });

  test("signed out opens the mobile menu with auth actions", () => {
    render(<LandingHeader />);

    fireEvent.click(screen.getByRole("button", { name: /toggle menu/i }));

    const signInButtons = screen.getAllByRole("button", { name: "Sign in" });
    const signUpButtons = screen.getAllByRole("button", { name: "Sign Up" });
    expect(signInButtons).toHaveLength(2);
    expect(signUpButtons).toHaveLength(2);

    fireEvent.click(signUpButtons[1]);

    expect(mockNavigate).toHaveBeenCalledWith("/login");
    expect(screen.getAllByRole("button", { name: "Sign Up" })).toHaveLength(1);
  });

  test("signed in shows Go to Dashboard and hides Sign in and Sign Up", () => {
    mockUseAuth.mockReturnValue({
      user: { username: "test", email: "test@gmail.com" },
      loading: false,
    });

    render(<LandingHeader />);

    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go to Dashboard" }));

    expect(mockNavigate).toHaveBeenCalledWith("/overview");
  });

  test("signed in mobile menu has a full-width Go to Dashboard that closes the menu", () => {
    mockUseAuth.mockReturnValue({
      user: { username: "test", email: "test@gmail.com" },
      loading: false,
    });

    render(<LandingHeader />);

    fireEvent.click(screen.getByRole("button", { name: /toggle menu/i }));

    const dashboardButtons = screen.getAllByRole("button", { name: "Go to Dashboard" });
    expect(dashboardButtons).toHaveLength(2);
    expect(dashboardButtons[1]).toHaveClass("w-full");
    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();

    fireEvent.click(dashboardButtons[1]);

    expect(mockNavigate).toHaveBeenCalledWith("/overview");
    expect(screen.getAllByRole("button", { name: "Go to Dashboard" })).toHaveLength(1);
  });

  test("loading shows no auth actions in the header or mobile menu", () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: true,
    });

    render(<LandingHeader />);

    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/go to dashboard/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /toggle menu/i }));

    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/go to dashboard/i)).not.toBeInTheDocument();
  });
});
