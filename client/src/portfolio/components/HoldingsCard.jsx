import { useState } from "react";
import {
  barScale,
  formatPctLabel,
  formatUnits,
} from "../analysisView.js";
import { useMoneyFormatters } from "../StealthContext.jsx";
import { INFO, TUTORIAL } from "../infoCopy.js";
import {
  CardFoot,
  CardMenu,
  Icon,
  InfoNote,
  RangeTabs,
  TickerLink,
  TutorialButton,
  TutorialCallout,
} from "./Common.jsx";

const RANGES = [
  { value: "1d", label: "1d" },
  { value: "7d", label: "7d" },
  { value: "1m", label: "1m" },
  { value: "3m", label: "3m" },
  { value: "6m", label: "6m" },
  { value: "ytd", label: "YTD" },
  { value: "1y", label: "1y" },
  { value: "5y", label: "5y" },
  { value: "all", label: "all" },
];

function axisLabel(value) {
  return (Math.abs(value - Math.round(value)) < 1e-9 ? String(Math.round(value)) : value.toFixed(1)) + "%";
}

export default function HoldingsCard({
  holdings,
  range,
  onRange,
  view,
  onView,
  onDetails,
  onCsv,
}) {
  const { formatMoney, formatMoneyWhole } = useMoneyFormatters();
  const [tutorial, setTutorial] = useState(false);
  const { max } = barScale(holdings.map((holding) => holding.ret));

  return (
    <article className="pf-card" id="holdings" data-card="holdings" aria-labelledby="holdings-title">
      <div className="pf-card-head">
        <div className="pf-card-title-row">
          <h2 className="pf-card-title" id="holdings-title">Holdings performance</h2>
          <InfoNote label="holdings performance" text={INFO.holdings} />
        </div>
        <div className="pf-card-actions">
          <div className="pf-view-toggle" role="group" aria-label="Holdings view">
            <button
              type="button"
              aria-pressed={view === "list"}
              aria-label="List view"
              title="List view"
              onClick={() => onView("list")}
            >
              <Icon name="list" />
            </button>
            <button
              type="button"
              aria-pressed={view === "grid"}
              aria-label="Grid view"
              title="Grid view"
              onClick={() => onView("grid")}
            >
              <Icon name="grid" />
            </button>
          </div>
          <CardMenu label="More holdings options" onDetails={onDetails} onCsv={onCsv} detailsLabel="Holdings details" />
        </div>
      </div>

      <div className="pf-controls">
        <RangeTabs
          options={RANGES}
          value={range}
          onChange={onRange}
          label="Holdings performance period"
        />
        <div className="pf-bench">
          <span>Since purchase · average cost</span>
          <TutorialButton open={tutorial} onToggle={() => setTutorial((value) => !value)} />
        </div>
      </div>

      {tutorial ? <TutorialCallout>{TUTORIAL.hold}</TutorialCallout> : null}

      {view === "grid" ? (
        <div className="holdings-grid" role="list">
          {holdings.map((holding) => {
            const badge = holding.ret > 0 ? "badge-up" : holding.ret < 0 ? "badge-down" : "badge-muted";
            return (
              <div className="holding-card" role="listitem" key={holding.symbol}>
                <div className="holding-card-top">
                  <TickerLink symbol={holding.symbol} className="holding-card-sym holding-sym" />
                  <span className={"badge " + badge}>{formatPctLabel(holding.ret)}</span>
                </div>
                <div className="holding-card-val">{formatMoneyWhole(holding.market_value)}</div>
                <div className="holding-card-sub">
                  {formatUnits(holding.units)} units · {holding.weight.toFixed(1)}% of portfolio
                </div>
                {holding.average_cost != null ? (
                  <div className="holding-card-sub">{formatMoney(holding.average_cost)} avg cost</div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {holdings.map((holding) => {
            const width = Math.max(0, Math.min(100, (Math.abs(holding.ret) / max) * 100));
            const cls = holding.ret > 0 ? "positive" : holding.ret < 0 ? "negative" : "";
            return (
              <div className="holding-row" key={holding.symbol}>
                <TickerLink symbol={holding.symbol} />
                <div className="holding-track">
                  <div
                    className={"holding-fill" + (holding.ret < 0 ? " is-down" : "")}
                    style={{ width: width.toFixed(1) + "%" }}
                  />
                </div>
                <span className={"holding-val " + cls}>{formatPctLabel(holding.ret)}</span>
              </div>
            );
          })}
          <div className="holding-axis" aria-hidden="true">
            <span>0%</span>
            <span>{axisLabel(max / 2)}</span>
            <span>{axisLabel(max)}</span>
          </div>
        </>
      )}

      <CardFoot onDetails={onDetails} />
    </article>
  );
}
