import { useState } from "react";
import { CalendarDays, LineChart as LineChartIcon, Search, TrendingDown } from "lucide-react";
import DipColumnChart from "../../dip/components/DipColumnChart.jsx";
import { buildDipRows, formatVariance } from "../../dip/dipChartHelpers.js";
import KpiRow from "../../portfolio/components/KpiRow.jsx";
import ValueCard from "../../portfolio/components/ValueCard.jsx";
import { formatMoney, slicePoints } from "../../portfolio/analysisView.js";
import {
  dipMovingAverageLabel,
  dipSelectedSymbol,
  dipTickerList,
  earningsDotClass,
  earningsLegend,
  earningsWeek,
  portfolioBenchmarkLabel,
  portfolioKpis,
  portfolioValuePoints,
} from "../sample-data/featureSlides";
import type { PortfolioValuePoint } from "../sample-data/featureSlides";

const dipRows = buildDipRows(
  Object.fromEntries(dipTickerList.map((ticker) => [ticker.symbol, ticker.variance])),
);

function buildInsight(points: PortfolioValuePoint[]) {
  if (points.length === 0) return "";
  const first = points[0];
  const latest = points[points.length - 1];
  const portfolioGain = latest.value + latest.dividends - (first.value + first.dividends);
  const benchmarkGain =
    latest.benchmarkValue + latest.benchmarkDividends - (first.benchmarkValue + first.benchmarkDividends);
  const difference = portfolioGain - benchmarkGain;
  const percent = latest.value ? (Math.abs(difference) / latest.value) * 100 : 0;
  return `Portfolio is ${difference >= 0 ? "ahead of" : "behind"} ${portfolioBenchmarkLabel} by ${formatMoney(Math.abs(difference))} (${percent.toFixed(2)}%) over the selected period.`;
}

export function DipFinderWindow() {
  const [selectedSymbol, setSelectedSymbol] = useState(dipSelectedSymbol);
  const selected = dipTickerList.find((ticker) => ticker.symbol === selectedSymbol) ?? dipTickerList[0];

  return (
    <div className="feature-window fw-dip">
      <div className="fw-bar">
        <div className="fw-heading">
          <span className="fw-logo-mark" aria-hidden="true">
            <TrendingDown className="od-icon" />
          </span>
          <div>
            <p className="fw-eyebrow">Watchlist screen</p>
            <h3 className="fw-title">Dip Finder</h3>
          </div>
        </div>
        <div className="fw-seg" aria-hidden="true">
          <span className="is-active">{dipMovingAverageLabel}</span>
          <span>50-day SMA</span>
        </div>
      </div>

      <div className="fw-dip-grid">
        <div className="fw-watch">
          <div className="fw-panel-head">
            <span className="fw-label">Watchlist</span>
            <span className="fw-count">{dipTickerList.length} tickers</span>
          </div>
          <div className="fw-search" aria-hidden="true">
            <Search className="od-icon" />
            <span>Search ticker…</span>
          </div>
          <ul className="fw-watch-list">
            {dipTickerList.map((ticker) => {
              const isSelected = ticker.symbol === selected.symbol;
              return (
                <li key={ticker.symbol} className={isSelected ? "fw-watch-row is-selected" : "fw-watch-row"}>
                  <span className="fw-badge">{ticker.symbol}</span>
                  <span className="fw-watch-name">
                    <strong>{ticker.name}</strong>
                    <small>{ticker.symbol}</small>
                  </span>
                  <span className={ticker.variance < 0 ? "fw-var fw-down" : "fw-var fw-up"}>
                    {formatVariance(ticker.variance)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="fw-dip-chart">
          <div className="fw-panel-head">
            <div>
              <span className="fw-label">Variance from {dipMovingAverageLabel}</span>
              <p className="fw-note">Bars below zero are trading under their long-run average.</p>
            </div>
          </div>
          <div className="fw-chart-body">
            <DipColumnChart rows={dipRows} onSelect={setSelectedSymbol} />
          </div>
          <div className="fw-dip-foot">
            <span className="fw-chip fw-chip-accent">{selected.symbol} selected</span>
            <span className="fw-note">
              {formatVariance(selected.variance)} vs {dipMovingAverageLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PortfolioWindow() {
  const [range, setRange] = useState("all");
  const sliced = slicePoints(portfolioValuePoints, range);
  const visiblePoints: PortfolioValuePoint[] = sliced.length ? sliced : portfolioValuePoints;

  return (
    <div className="feature-window fw-pf">
      <div className="fw-bar">
        <div className="fw-heading">
          <span className="fw-logo-mark" aria-hidden="true">
            <LineChartIcon className="od-icon" />
          </span>
          <div>
            <p className="fw-eyebrow">Paper portfolio</p>
            <h3 className="fw-title">Portfolio</h3>
          </div>
        </div>
        <div className="fw-chips">
          <span className="fw-chip">Demo account</span>
          <span className="fw-chip fw-chip-accent">Share view</span>
        </div>
      </div>

      <KpiRow kpis={portfolioKpis} />
      <ValueCard
        points={visiblePoints}
        range={range}
        onRange={setRange}
        onCustom={() => {}}
        benchmarkLabel={portfolioBenchmarkLabel}
        insight={buildInsight(visiblePoints)}
        onDetails={() => {}}
        onSelectBenchmark={() => {}}
      />
    </div>
  );
}

export function EarningsWindow() {
  return (
    <div className="feature-window fw-earnings">
      <div className="fw-bar">
        <div className="fw-heading">
          <span className="fw-logo-mark" aria-hidden="true">
            <CalendarDays className="od-icon" />
          </span>
          <div>
            <p className="fw-eyebrow">Event calendar</p>
            <h3 className="fw-title">Earnings calendar</h3>
          </div>
        </div>
        <div className="fw-seg" aria-hidden="true">
          <span className="is-active">Week</span>
          <span>Month</span>
        </div>
      </div>

      <div className="fw-earn-toolbar">
        <div className="fw-earn-nav" aria-hidden="true">
          <span className="fw-seg-arrow">‹</span>
          <strong>{earningsWeek.rangeLabel}</strong>
          <span className="fw-seg-arrow">›</span>
        </div>
        <div className="fw-earn-legend">
          {earningsLegend.map((item) => (
            <span key={item.kind}>
              <i className={`fw-dot ${earningsDotClass[item.kind]}`} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <div className="fw-week" role="group" aria-label={earningsWeek.ariaLabel} tabIndex={0}>
        {earningsWeek.days.map((day) => (
          <div key={day.date} className={day.isToday ? "fw-day is-today" : "fw-day"}>
            <div className="fw-day-head">
              <span className="fw-day-name">
                {day.name}
                {day.isToday ? <span className="fw-today">Today</span> : null}
              </span>
              <span className="fw-day-date">{day.date}</span>
            </div>
            <div className="fw-day-body">
              {day.sessions.length === 0 ? (
                <p className="fw-empty">No earnings</p>
              ) : (
                day.sessions.map((session) => (
                  <div className="fw-earn-group" key={session.kind}>
                    <p className="fw-group-label">
                      <i className={`fw-dot ${earningsDotClass[session.kind]}`} aria-hidden="true" />
                      {session.label}
                    </p>
                    <div className="fw-earn-cards">
                      {session.tickers.map((ticker) => (
                        <div className="fw-earn-card" key={ticker.symbol}>
                          <span className="fw-logo" aria-hidden="true">
                            {ticker.monogram}
                          </span>
                          <span className="fw-earn-name">
                            <strong>{ticker.symbol}</strong>
                            <small>{ticker.name}</small>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="fw-note">Demo calendar with sample dates and estimated report times.</p>
    </div>
  );
}
