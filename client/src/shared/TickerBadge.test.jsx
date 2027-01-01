import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import TickerBadge from "./TickerBadge.jsx";

describe("TickerBadge", () => {
  test("loads the logo for a plain ticker", () => {
    const { container } = render(<TickerBadge symbol="AAPL" size={30} />);

    const img = container.querySelector("img.ticker-logo");
    expect(img).toBeInTheDocument();
    expect(img.getAttribute("src")).toContain("/ticker/AAPL?");
    expect(screen.queryByTestId("ticker-chip")).not.toBeInTheDocument();
  });

  test("falls back to the ticker chip when the logo fails", () => {
    const { container } = render(<TickerBadge symbol="VRSA" size={30} />);

    fireEvent.error(container.querySelector("img.ticker-logo"));

    expect(container.querySelector("img.ticker-logo")).not.toBeInTheDocument();
    expect(screen.getByTestId("ticker-chip")).toHaveTextContent("VRSA");
  });

  test("tries the dash-form ticker before giving up on a share-class symbol", () => {
    const { container } = render(<TickerBadge symbol="AKO.A" size={30} />);

    const first = container.querySelector("img.ticker-logo");
    expect(first.getAttribute("src")).toContain("/ticker/AKO.A?");
    fireEvent.error(first);

    const second = container.querySelector("img.ticker-logo");
    expect(second).toBeInTheDocument();
    expect(second.getAttribute("src")).toContain("/ticker/AKO-A?");
    expect(screen.queryByTestId("ticker-chip")).not.toBeInTheDocument();

    fireEvent.error(second);
    expect(screen.getByTestId("ticker-chip")).toHaveTextContent("AKO.A");
  });
});
