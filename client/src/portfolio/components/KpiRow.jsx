import { useMoneyFormatters } from "../StealthContext.jsx";
import { INFO } from "../infoCopy.js";
import { Icon, InfoNote, Tri } from "./Common.jsx";
import { formatPercent } from "../analysisView.js";

export default function KpiRow({ kpis }) {
  const { formatMoney, signedMoney } = useMoneyFormatters();
  const profit = Number(kpis.profit) || 0;
  const flat = Math.abs(profit) < 0.005;
  const profitClass = profit > 0.004 ? "positive" : profit < -0.004 ? "negative" : "";
  const todayPositive = (kpis.todayChange || 0) >= 0;
  const incomeYield = formatPercent(kpis.forwardYieldPct, 2);
  const growth = Number(kpis.dividendGrowthPct);
  const growthValue = kpis.dividendGrowthPct == null ? null : growth;
  const hasGrowth = growthValue !== null && Number.isFinite(growthValue);

  return (
    <section className="pf-stats" aria-label="Portfolio at a glance">
      <article className="stat-card" aria-label="Value">
        <div className="stat-label">
          <Icon name="bars" />
          <span>Value</span>
          <InfoNote label="portfolio value" text={INFO.value} />
        </div>
        <div className="stat-value">{formatMoney(kpis.value)}</div>
        <div className="stat-sub">{formatMoney(kpis.costBasis)} cost basis</div>
      </article>

      <article className="stat-card" aria-label="Total profit">
        <div className="stat-label">
          <Icon name="trend" />
          <span>Total profit</span>
          <InfoNote label="total profit" text={INFO.profit} />
        </div>
        <div className={"stat-value " + profitClass}>
          <span>{signedMoney(kpis.profit)}</span>
          {flat ? null : (
            <small>
              <Tri up={profit > 0} /> {formatPercent(kpis.returnPct, 2)}
            </small>
          )}
        </div>
        <div className="stat-sub">
          <span className={todayPositive ? "up" : "down"}>
            <Tri up={todayPositive} /> {signedMoney(kpis.todayChange)} ({formatPercent(Math.abs(kpis.todayPct || 0), 2)}) today
          </span>
        </div>
      </article>

      <article className="stat-card" aria-label="Internal rate of return">
        <div className="stat-label">
          <Icon name="pct" />
          <span>IRR</span>
          <InfoNote label="IRR" text={INFO.irr} />
        </div>
        <div className="stat-value">{formatPercent(kpis.irr, 2)}</div>
        <div className="stat-sub">{formatPercent(kpis.holdingsReturn, 2)} current holdings</div>
      </article>

      <article className="stat-card" aria-label="Passive income">
        <div className="stat-label">
          <Icon name="income" />
          <span>Passive income</span>
          <InfoNote label="passive income" text={INFO.passive} />
        </div>
        <div className="stat-value">
          <span>{incomeYield}</span>
          {hasGrowth ? (
            <small>
              <Tri up={growthValue >= 0} /> {Math.abs(growthValue).toFixed(0)}%
            </small>
          ) : null}
        </div>
        <div className="stat-sub">
          {kpis.forwardIncome != null ? <span>{formatMoney(kpis.forwardIncome)}</span> : null} est. annually
        </div>
      </article>
    </section>
  );
}
