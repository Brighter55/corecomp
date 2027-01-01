import { render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import PrivacyPolicy from "./PrivacyPolicy.jsx";

vi.mock("./design/PublicHeader.jsx", () => ({
  default: () => <header data-testid="public-header" />,
}));

vi.mock("./design/AppFooter.jsx", () => ({
  default: () => <footer data-testid="app-footer" />,
}));

describe("PrivacyPolicy", () => {
  test("renders the policy inside the public shell", () => {
    render(<PrivacyPolicy />);

    expect(screen.getByTestId("public-header")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(screen.getByText("Last updated: 3/2/26")).toBeInTheDocument();
  });

  test("lists every policy section in order", () => {
    render(<PrivacyPolicy />);

    const sections = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(sections).toEqual([
      "Information we collect",
      "How we use these informations",
      "Google User Data",
      "Data Sharing",
      "Data Storage & Security",
      "Contact",
    ]);
  });

  test("links the contact address", () => {
    render(<PrivacyPolicy />);

    const contact = screen.getByRole("link", { name: "support@corecomp.cc" });
    expect(contact).toHaveAttribute("href", "mailto:support@corecomp.cc");
    const contactSection = contact.closest("section");
    expect(within(contactSection).getByRole("heading", { level: 2 })).toHaveTextContent("Contact");
  });
});
