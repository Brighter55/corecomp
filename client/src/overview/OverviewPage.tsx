import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AppHeader from "../design/AppHeader.jsx";
import AppFooter from "../design/AppFooter.jsx";
import { Badge } from "../design/primitives.jsx";
import Sparkline from "../design/charts/Sparkline.jsx";
import HeroSearch from "./HeroSearch.jsx";
import { authenticatedClient } from "../helpers/api.js";
import { formatToUnits } from "../helpers/GraphsHelper.js";
import "./overview.css";

/** One ranked mover, as `/pages/trending` returns it. */
type Mover = {
  symbol: string;
  name: string | null;
  price: number;
  percentChange: number;
  volume: number | null;
  marketCap: number | null;
  spark: number[];
};

const SKELETON_CARDS = 4;

function formatPercent(value: number) {
  // The sign is part of the display, not the number: "+1.44%" / "-2.45%".
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function formatPrice(value: number) {
  // A share price is money to the cent. formatToUnits rounds only on its tier
  // path, so below $1M it passes a raw float -- live data renders "$339.17999".
  return `$${value.toFixed(2)}`;
}

function OverviewPage() {
  const navigate = useNavigate();

  // null means "still loading" -- distinct from [] which means "loaded, but the
  // ranking came back empty".
  const [movers, setMovers] = useState<Mover[] | null>(null);
  const [trendingError, setTrendingError] = useState(false);
  const requestRef = useRef(0);
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ prev: true, next: false });

  useEffect(() => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    let isActive = true;

    const isStale = () => !isActive || requestRef.current !== requestId;

    const fetchMovers = async () => {
      try {
        // `payload` is required to make this a POST -- authenticatedClient
        // sends a GET without one, and the view only accepts POST. Not the
        // retry helper: its 403 branch navigates to /login, which is wrong for
        // a public page.
        const response = await authenticatedClient({
          endpoint: "/pages/trending",
          payload: {},
        });
        if (isStale()) return;

        if (!response.ok) {
          setTrendingError(true);
          return;
        }

        const body = await response.json();
        if (isStale()) return;

        setMovers(body?.movers ?? []);
      } catch {
        if (isStale()) return;
        setTrendingError(true);
      }
    };

    fetchMovers();
    return () => {
      isActive = false;
    };
  }, []);

  const syncEdges = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const max = rail.scrollWidth - rail.clientWidth;
    setEdges({ prev: rail.scrollLeft <= 2, next: rail.scrollLeft >= max - 2 });
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    rail.addEventListener("scroll", syncEdges, { passive: true });
    window.addEventListener("resize", syncEdges);
    syncEdges();
    return () => {
      rail.removeEventListener("scroll", syncEdges);
      window.removeEventListener("resize", syncEdges);
    };
  }, [syncEdges, movers, trendingError]);

  function scrollRail(direction: number) {
    const rail = railRef.current;
    if (!rail) return;
    const card = rail.querySelector<HTMLElement>(".mover-card");
    const step = card && card.offsetWidth ? card.offsetWidth + 16 : 300;
    if (typeof rail.scrollBy === "function") {
      rail.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  }

  const isLoading = movers === null && !trendingError;
  const hasMovers = (movers?.length ?? 0) > 0;
  // An empty ranking hides the section outright -- an empty rail reads as
  // broken. Loading and error keep it, so the page does not jump.
  const showTrending = isLoading || trendingError || hasMovers;
  const arrowsDisabled = isLoading || trendingError;

  return (
    <>
      <AppHeader />
      <main id="main" className="app-main">
        <section className="ov-hero">
          <div className="app-container">
            <div className="ov-hero-inner">
              <h1 className="ov-title">CoreComp</h1>
              <p className="ov-tag">An every core detail of a company app</p>
              <HeroSearch />
            </div>
          </div>
        </section>

        {showTrending && (
          <section className="ov-movers" aria-labelledby="movers-title">
            <div className="app-container">
              <div className="movers-head">
                <h2 className="section-title" id="movers-title">Today's movers</h2>
                <div className="movers-nav">
                  <button
                    className="rail-btn"
                    type="button"
                    aria-label="Scroll movers left"
                    onClick={() => scrollRail(-1)}
                    disabled={arrowsDisabled || edges.prev}
                  >
                    <ChevronLeft className="od-icon" aria-hidden="true" />
                  </button>
                  <button
                    className="rail-btn"
                    type="button"
                    aria-label="Scroll movers right"
                    onClick={() => scrollRail(1)}
                    disabled={arrowsDisabled || edges.next}
                  >
                    <ChevronRight className="od-icon" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {trendingError ? (
                <p role="alert" className="notice-bar" style={{ marginTop: 22 }}>
                  Movers are unavailable right now. Try again in a little while.
                </p>
              ) : isLoading ? (
                <div className="movers-rail" data-testid="trending-loading" ref={railRef}>
                  {Array.from({ length: SKELETON_CARDS }).map((_, index) => (
                    <div key={index} className="mover-card mover-card--skeleton" aria-hidden="true" />
                  ))}
                </div>
              ) : (
                <div className="movers-rail" id="movers-rail" ref={railRef} tabIndex={-1}>
                  {(movers ?? []).map((mover) => {
                    const up = mover.percentChange >= 0;
                    return (
                      <button
                        key={mover.symbol}
                        className="mover-card"
                        type="button"
                        aria-label={`Open ${mover.symbol}${mover.name ? `, ${mover.name}` : ""}`}
                        onClick={() => navigate(`/overview/${encodeURIComponent(mover.symbol)}`)}
                      >
                        <span className="mover-sym">{mover.symbol}</span>
                        <Badge tone={up ? "up" : "down"}>{formatPercent(mover.percentChange)}</Badge>
                        <span className="mover-name">{mover.name || ""}</span>
                        <span className="mover-price">{formatPrice(mover.price)}</span>
                        <span className="mover-meta">
                          Vol: {formatToUnits(mover.volume, { prefix: "" })} &bull; Cap:{" "}
                          {formatToUnits(mover.marketCap)}
                        </span>
                        <span className="mover-spark" aria-hidden="true">
                          <Sparkline
                            values={mover.spark ?? []}
                            color={up ? "var(--chart-up)" : "var(--chart-down)"}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
      <AppFooter />
    </>
  );
}

export default OverviewPage;
