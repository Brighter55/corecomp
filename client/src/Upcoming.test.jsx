import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import Upcoming from "./Upcoming.jsx";

vi.mock("./design/PublicHeader.jsx", () => ({
  default: () => <header data-testid="public-header" />,
}));

vi.mock("./design/AppFooter.jsx", () => ({
  default: () => <footer data-testid="app-footer" />,
}));

describe("Upcoming", () => {
  test("renders the changelog masthead and the current version", () => {
    render(<Upcoming />);

    expect(screen.getByTestId("public-header")).toBeInTheDocument();
    expect(screen.getByTestId("app-footer")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Upcoming" })).toBeInTheDocument();
    expect(screen.getByText(/The current build is/)).toHaveTextContent("The current build is 0.12.2.");
  });

  test("every release has an index entry and a section, newest first", () => {
    render(<Upcoming />);

    const index = screen.getByRole("navigation", { name: "Versions" });
    const links = within(index).getAllByRole("link");
    const sections = document.querySelectorAll(".up-version");

    expect(links.length).toBe(sections.length);
    expect(links[0]).toHaveTextContent("Version 0.12.2");
    expect(links[0]).toHaveAttribute("href", "#v0-12-2");
    expect(links[0]).toHaveClass("is-current");
    expect(sections[0].id).toBe("v0-12-2");
    expect(within(sections[0]).getByRole("heading", { level: 2 })).toHaveTextContent("Version 0.12.2");
    expect(within(sections[0]).getByText("Current version")).toBeInTheDocument();
    expect(within(sections[0]).getAllByRole("listitem")).toHaveLength(2);

    const oldest = sections[sections.length - 1];
    expect(oldest.id).toBe("v0-1-0");
    expect(within(oldest).queryByText("Current version")).not.toBeInTheDocument();
  });

  test("clicking an index entry moves the current highlight", () => {
    render(<Upcoming />);
    const link = screen.getByRole("link", { name: /Version 0\.12\.0/ });

    fireEvent.click(link);

    expect(link).toHaveClass("is-current");
    expect(screen.getByRole("link", { name: /Version 0\.12\.2/ })).not.toHaveClass("is-current");
  });
});
