import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import BarChart from "./BarChart.jsx";
import LineChart from "./LineChart.jsx";
import Sparkline from "./Sparkline.jsx";

describe("LineChart", () => {
  test("renders one path per series and falls back to an empty state", () => {
    const { container, rerender } = render(
      <LineChart
        label="Revenue"
        labels={["2025", "2026"]}
        series={[{ label: "Revenue", color: "var(--chart-up)", area: true, values: [10, 20] }]}
      />,
    );
    expect(screen.getByRole("img", { name: "Revenue" })).toBeInTheDocument();
    expect(container.querySelectorAll("path")).toHaveLength(2);

    rerender(<LineChart series={[]} empty="Nothing to chart" />);
    expect(screen.getByText("Nothing to chart")).toBeInTheDocument();
  });

  test("dots-only mode draws one marker per value and no connecting line", () => {
    const { container } = render(
      <LineChart
        label="EPS"
        labels={["2024", "2025", "2026"]}
        series={[{ label: "Reported EPS", color: "var(--chart-up)", values: [1, 3, 2] }]}
        showLine={false}
        pointRadius={4.5}
      />,
    );

    expect(container.querySelectorAll("circle.cc-dot")).toHaveLength(3);
    expect(container.querySelectorAll("path")).toHaveLength(0);
  });
});

describe("BarChart", () => {
  test("each category is a labelled hit target that reports selection", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <BarChart
        label="Variance"
        onSelect={onSelect}
        categories={[
          { label: "AAPL", values: { v: 4 } },
          { label: "INTC", values: { v: -6 } },
        ]}
        colorByValue
        format={(v) => `${v}%`}
      />,
    );
    const svg = screen.getByRole("img", { name: "Variance" });
    expect(within(svg).getByRole("button", { name: "AAPL: AAPL 4%" })).toBeInTheDocument();
    await user.click(within(svg).getByRole("button", { name: "INTC: INTC -6%" }));
    expect(onSelect).toHaveBeenCalledWith(1, { label: "INTC", values: { v: -6 } });
  });
});

describe("Sparkline", () => {
  test("renders an aria-hidden trend line and nothing for empty data", () => {
    const { container, rerender } = render(<Sparkline values={[1, 3, 2]} />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    rerender(<Sparkline values={[]} />);
    expect(container.querySelector("svg")).toBeNull();
  });
});
