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

  test("reduces x ticks when long labels would collide", () => {
    const labels = Array.from({ length: 6 }, (_, i) => `very long period label ${i}`);
    const { container } = render(
      <LineChart
        label="Long labels"
        labels={labels}
        xTicks={6}
        width={560}
        series={[{ label: "Value", color: "var(--chart-up)", values: [1, 2, 3, 4, 5, 6] }]}
      />,
    );
    const xLabels = Array.from(container.querySelectorAll("text.cc-axis-label")).filter((node) =>
      node.textContent.startsWith("very long period label"),
    );
    expect(xLabels).toHaveLength(3);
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

  const eightQuarterCategories = [
    "2024-12-26",
    "2025-03-26",
    "2025-06-26",
    "2025-09-26",
    "2025-12-26",
    "2026-03-26",
    "2026-06-26",
    "2026-09-26",
  ].map((label) => ({ label, values: { v: 10 } }));

  const barXLabels = (container) =>
    Array.from(container.querySelectorAll('text.cc-axis-label[text-anchor="middle"]'));

  test("thins long ISO date labels so neighbours do not overlap", () => {
    const { container } = render(
      <BarChart label="Quarterly" categories={eightQuarterCategories} width={560} height={200} />,
    );
    const labels = barXLabels(container);
    expect(labels).toHaveLength(4);
    const xs = labels.map((node) => Number(node.getAttribute("x")));
    xs.slice(1).forEach((x, index) => {
      expect(x - xs[index]).toBeGreaterThanOrEqual(120);
    });
  });

  test("shows every label when compact dates fit the bar spacing", () => {
    const { container } = render(
      <BarChart
        label="Quarterly"
        categories={eightQuarterCategories}
        xFormat={(label) => `Dec '${label.slice(2, 4)}`}
        width={560}
        height={200}
      />,
    );
    expect(barXLabels(container)).toHaveLength(8);
  });

  test("keeps every label for short ticker names", () => {
    const categories = ["AAPL", "MSFT", "GOOG", "AMZN", "META", "NVDA", "TSLA", "NFLX"].map((label) => ({
      label,
      values: { v: 1 },
    }));
    const { container } = render(
      <BarChart label="Tickers" categories={categories} width={560} height={200} />,
    );
    expect(barXLabels(container)).toHaveLength(8);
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
