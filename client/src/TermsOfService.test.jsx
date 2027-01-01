import { render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import TermsOfService from "./TermsOfService.jsx";

vi.mock("./design/PublicHeader.jsx", () => ({
  default: () => <header data-testid="public-header" />,
}));

vi.mock("./design/AppFooter.jsx", () => ({
  default: () => <footer data-testid="app-footer" />,
}));

describe("TermsOfService", () => {
  test("renders the terms inside the public shell", () => {
    render(<TermsOfService />);

    expect(screen.getByTestId("public-header")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Terms of Service" })).toBeInTheDocument();
    expect(screen.getByText("Last updated: 3/2/26")).toBeInTheDocument();
  });

  test("lists the agreed terms and the update notice", () => {
    render(<TermsOfService />);

    const section = screen.getByRole("heading", {
      level: 2,
      name: "By using this application, you agree to the following",
    }).closest("section");

    const items = within(section).getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual([
      "You will use the service lawfully",
      'The service is provided "as is" with no warranties',
      "We may suspend or terminate accounts for misuse",
      "We are not liable for damages resulting from use of the service",
    ]);
    expect(within(section).getByText("These terms may be updated at any time")).toBeInTheDocument();
  });
});
