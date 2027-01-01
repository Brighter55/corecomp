import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, TrendingDown, TrendingUp, X } from "lucide-react";
import AppHeader from "../design/AppHeader.jsx";
import AppFooter from "../design/AppFooter.jsx";
import { IconButton, SegmentedControl } from "../design/primitives.jsx";
import { cx } from "../design/utils.js";
import { authenticatedClient } from "../helpers/api.js";
import Explanation from "../shared/Explanation.jsx";
import DipColumnChart from "./components/DipColumnChart.jsx";
import WatchlistSidebar from "./components/WatchlistSidebar.jsx";
import { useDipWatchlist } from "./useDipWatchlist.js";
import {
    DEFAULT_SMA_WINDOW,
    SMA_WINDOWS,
    buildDipRows,
    buildSymbolEntries,
    buildVarianceByWindow,
} from "./dipChartHelpers.js";
import "./dip.css";

const QUOTA_MESSAGE =
    "You've used all 5 free symbols for this month. Sign in for unlimited access.";
const UNAVAILABLE_MESSAGE = "Dip data is unavailable right now. Try again in a moment.";

// Same bold-header shape as the overview graph explanations, so the ? affordance
// reads consistently across the app. Held to the length of those (this is ~230
// words; the longest existing one is ~420): the popover sets a max width but no
// max height, so a much longer body would run past the bottom of the viewport.
const dipFinderExplanation = (
    <div className="space-y-3">
        <p className="text-sm font-bold text-[var(--text-main)]">What is it?</p>
        <p className="text-sm text-[var(--text-main)]">
            Dip Finder measures how far each stock in your watchlist sits above or below
            its own moving average. A deeply negative reading means the price has fallen
            well under its recent trend — a dip.
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">The two averages</p>
        <p className="text-sm text-[var(--text-main)]">
            The 50-day average is the medium-term trend: the last 50 trading days of
            closing prices, divided by 50. The 200-day average spans roughly ten months and
            moves slowly, so it shows the longer direction the stock has been travelling in.
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Calculation</p>
        <p className="text-sm font-mono text-[var(--text-main)]">
            Variance % = (Price − SMA) / SMA × 100
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Reading the chart</p>
        <p className="text-sm text-[var(--text-main)]">
            Columns are coloured on a green-to-red ramp by distance from the average —
            green above it, red below — so the deepest dips stand out. The value axis is
            fixed from +15% to −30%, so a bar means the same thing whatever is on your
            watchlist. Switch between the 50-day and 200-day windows to compare a
            short-term pullback against the longer trend.
        </p>
        <p className="text-sm font-bold text-[var(--text-main)]">Interpretation</p>
        <div className="flex items-start gap-2">
            <TrendingDown className="mt-0.5 w-10 rounded-md text-red-600" />
            <p className="text-sm text-[var(--text-main)]">
                A deeply negative variance means the price is well below its average. That
                can be a short-term pullback within an intact trend, or the start of
                something worse — the 200-day reading is what separates the two.
            </p>
        </div>
        <div className="flex items-start gap-2">
            <TrendingUp className="mt-0.5 w-10 rounded-md text-green-600" />
            <p className="text-sm text-[var(--text-main)]">
                Variance near zero means the price is sitting on its trend — neither
                stretched nor discounted. Dip Finder surfaces the candidates; the
                fundamentals tell you which is which.
            </p>
        </div>
    </div>
);

function DipPage() {
    const [smaWindow, setSmaWindow] = useState(DEFAULT_SMA_WINDOW);
    const { symbols: watchlistSymbols, add, remove } = useDipWatchlist();
    const [selectedSymbol, setSelectedSymbol] = useState(null);
    const [expanded, setExpanded] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const requestRef = useRef(0);

    useEffect(() => {
        if (!expanded) return undefined;
        function onKeyDown(event) {
            if (event.key === "Escape") setExpanded(false);
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [expanded]);

    useEffect(() => {
        // An empty watchlist short-circuits without a request, so a visitor who
        // has added nothing spends none of their 5 free symbols.
        if (watchlistSymbols.length === 0) {
            requestRef.current += 1;
            setResults([]);
            setLoading(false);
            setError(null);
            return;
        }

        const requestId = requestRef.current + 1;
        requestRef.current = requestId;
        setLoading(true);
        setError(null);

        (async () => {
            try {
                // Deliberately authenticatedClient, not authenticatedClientWithRetry:
                // the retry helper sleeps 60s on a 503 and recurses, and its 403
                // branch navigates away from the page mid-interaction.
                const response = await authenticatedClient({
                    endpoint: "/pages/dip",
                    payload: { symbols: watchlistSymbols },
                });

                const data = await response.json().catch(() => null);

                if (requestRef.current !== requestId) {
                    return;
                }

                if (!response.ok) {
                    const detail = data && typeof data === "object" ? data.detail : null;
                    setResults([]);
                    setError(detail === "quota_exceeded" ? QUOTA_MESSAGE : UNAVAILABLE_MESSAGE);
                    return;
                }

                setResults(Array.isArray(data?.results) ? data.results : []);
            } catch {
                if (requestRef.current === requestId) {
                    setResults([]);
                    setError(UNAVAILABLE_MESSAGE);
                }
            } finally {
                if (requestRef.current === requestId) {
                    setLoading(false);
                }
            }
        })();
    }, [watchlistSymbols]);

    const entriesBySymbol = useMemo(
        () => new Map(buildSymbolEntries(results).map((entry) => [entry.symbol, entry])),
        [results],
    );

    // Driven by the watchlist, not by the response, so a ticker still shows (and
    // can still be removed) while the request is in flight or after it failed.
    const watchlist = useMemo(
        () =>
            watchlistSymbols.map(
                (symbol) => entriesBySymbol.get(symbol) ?? { symbol, name: symbol },
            ),
        [watchlistSymbols, entriesBySymbol],
    );

    // Recomputing from the already-fetched results is what makes the 50/200
    // toggle free: both windows arrive in one response, so switching never
    // re-meters the visitor.
    const rows = useMemo(
        () => buildDipRows(buildVarianceByWindow(results, smaWindow)),
        [results, smaWindow],
    );

    function handleAdd(symbol) {
        add(symbol);
    }

    function handleRemove(symbol) {
        remove(symbol);
        setSelectedSymbol((previous) => (previous === symbol ? null : previous));
    }

    // Note the states below avoid role="status": the sidebar already uses it for
    // its notices, and two live regions under the same role is ambiguous both for
    // screen readers and for tests querying by role.
    function renderChartBody() {
        if (loading) {
            return (
                <p className="dip-state" data-testid="dip-loading">
                    Loading dip data…
                </p>
            );
        }

        if (error) {
            return (
                <p role="alert" className="notice-bar">
                    {error}
                </p>
            );
        }

        if (watchlistSymbols.length === 0) {
            return (
                <p className="dip-state" data-testid="dip-empty">
                    Add a ticker to your watchlist to see how far it has dipped below
                    its moving average.
                </p>
            );
        }

        if (rows.length === 0) {
            return (
                <p className="dip-state" data-testid="dip-empty">
                    No moving-average data for your watchlist yet.
                </p>
            );
        }

        return <DipColumnChart rows={rows} onSelect={setSelectedSymbol} />;
    }

    return (
        <>
            <AppHeader />
            <main id="main" className="app-main">
                <section className="masthead">
                    <div className="app-container">
                        {/* The explanation stays a sibling of the h1, never a child: a button
                            inside the heading would join its accessible name. */}
                        <div className="dip-title-row">
                            <h1 className="masthead-title" style={{ marginTop: 0 }}>Dip Finder</h1>
                            <Explanation explanation={dipFinderExplanation} />
                        </div>
                        <p className="masthead-sub">
                            Build a watchlist and see which tickers trade furthest below their moving average.
                        </p>
                    </div>
                </section>

                <div className="dip-body">
                    <div className="app-container">
                        <div className="dip-layout">
                            <WatchlistSidebar
                                items={watchlist}
                                selectedSymbol={selectedSymbol}
                                onSelect={setSelectedSymbol}
                                onAdd={handleAdd}
                                onRemove={handleRemove}
                            />

                            <section
                                className={cx("dip-chart-card", expanded && "is-expanded")}
                                aria-labelledby="dip-chart-title"
                            >
                                <div className="dip-chart-head">
                                    <div>
                                        <h2 className="dip-chart-title" id="dip-chart-title">
                                            Price vs {smaWindow}d SMA
                                        </h2>
                                        <p className="dip-chart-sub">
                                            Variance from {smaWindow}-day simple moving average
                                        </p>
                                    </div>

                                    <div className="dip-chart-controls">
                                        <SegmentedControl
                                            label="Moving average window"
                                            value={smaWindow}
                                            onChange={setSmaWindow}
                                            options={SMA_WINDOWS.map((window) => ({
                                                value: window.key,
                                                label: window.label,
                                            }))}
                                        />
                                        <IconButton
                                            label={expanded ? "Close graph" : "Expand chart"}
                                            onClick={() => setExpanded((value) => !value)}
                                        >
                                            {expanded ? (
                                                <X className="od-icon" aria-hidden="true" />
                                            ) : (
                                                <Maximize2 className="od-icon" aria-hidden="true" />
                                            )}
                                        </IconButton>
                                    </div>
                                </div>

                                <div className="dip-chart-wrap" data-testid="dip-chart-body">
                                    {renderChartBody()}
                                </div>

                                <p className="acc-note" style={{ textAlign: "center", marginTop: 14 }}>
                                    Bars below zero sit under the moving average; bars above zero sit over
                                    it. Click a bar or a watchlist ticker to select it.
                                </p>
                            </section>
                        </div>
                    </div>
                </div>
            </main>
            <AppFooter />
        </>
    );
}

export default DipPage;
