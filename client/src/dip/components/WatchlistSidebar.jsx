import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { authenticatedClient } from "../../helpers/api.js";
import TickerBadge from "../../shared/TickerBadge.jsx";
import { Monogram } from "../../design/primitives.jsx";
import { cx } from "../../design/utils.js";
import { filterSymbols, findSymbolEntry } from "../dipChartHelpers.js";

const DEBOUNCE_MS = 300;

// The symbol-search endpoint returns DB rows, but a live row is still normalised
// here so that filterSymbols and the render sites can rely on a real string.
function normalizeSuggestion(entry) {
    if (!entry || typeof entry !== "object") {
        return null;
    }

    const symbol = typeof entry.symbol === "string" ? entry.symbol.trim().toUpperCase() : "";

    if (!symbol) {
        return null;
    }

    return { symbol, name: String(entry.name ?? symbol) };
}

function WatchlistSidebar({ items, selectedSymbol, onSelect, onAdd, onRemove }) {
    const [query, setQuery] = useState("");
    const [notice, setNotice] = useState(null);
    const [suggestions, setSuggestions] = useState([]);

    // Same debounce + sequence-guard shape as shared/SymbolSearch.jsx: the
    // requestId check stops a slow early response from overwriting a later one.
    const debounceRef = useRef(null);
    const requestRef = useRef(0);

    useEffect(() => {
        const trimmed = query.trim();

        if (!trimmed) {
            requestRef.current += 1;
            setSuggestions([]);
            return undefined;
        }

        const requestId = requestRef.current + 1;
        requestRef.current = requestId;

        debounceRef.current = window.setTimeout(async () => {
            try {
                // AllowAny on the server, so typing costs no quota.
                const response = await authenticatedClient({
                    endpoint: "/pages/symbol-search",
                    payload: { symbol: trimmed },
                });

                const data = await response.json();

                if (requestRef.current !== requestId) {
                    return;
                }

                if (!response.ok) {
                    setSuggestions([]);
                    return;
                }

                setSuggestions(
                    Array.isArray(data) ? data.map(normalizeSuggestion).filter(Boolean) : [],
                );
            } catch {
                if (requestRef.current === requestId) {
                    setSuggestions([]);
                }
            }
        }, DEBOUNCE_MS);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [query]);

    const held = items.map((item) => item.symbol);
    const matches = filterSymbols(suggestions, query, held);

    function commit(rawSymbol) {
        const entry = findSymbolEntry(suggestions, rawSymbol);

        if (!entry) {
            setNotice(`No match for "${rawSymbol.trim().toUpperCase()}" in our symbol list`);
            return;
        }

        if (held.includes(entry.symbol)) {
            setNotice(`${entry.symbol} is already in your watchlist`);
            return;
        }

        onAdd(entry.symbol);
        setQuery("");
        setNotice(null);
    }

    function handleKeyDown(event) {
        if (event.key === "Enter") {
            event.preventDefault();
            // Prefer the first suggestion so Enter behaves like the dropdown,
            // and fall back to the raw text so the notice still fires on a miss.
            commit(matches.length > 0 ? matches[0].symbol : query);
            return;
        }

        if (event.key === "Escape") {
            setQuery("");
            setNotice(null);
        }
    }

    return (
        <aside className="watch-card" aria-label="Watchlist">
            <div>
                <div className="watch-search">
                    <label htmlFor="dip-ticker-search" className="sr-only">
                        Search ticker
                    </label>
                    <Search className="od-icon search-icon" aria-hidden="true" />
                    <input
                        id="dip-ticker-search"
                        type="search"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setNotice(null);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder="Search Ticker..."
                        aria-label="Search ticker"
                        autoComplete="off"
                        spellCheck="false"
                        aria-controls="watch-results"
                        aria-expanded={query.trim().length > 0}
                    />

                    {query.trim() ? (
                        <div
                            className="watch-results"
                            id="watch-results"
                            role="listbox"
                            aria-label="Ticker suggestions"
                        >
                            {matches.map((entry) => (
                                <button
                                    key={entry.symbol}
                                    type="button"
                                    role="option"
                                    aria-selected={false}
                                    onClick={() => commit(entry.symbol)}
                                    className="watch-result"
                                >
                                    <Monogram symbol={entry.symbol} size="sm" />
                                    <strong>{entry.symbol}</strong>
                                    <span>{entry.name}</span>
                                </button>
                            ))}
                            {matches.length === 0 ? (
                                <div className="watch-empty">No matching symbols.</div>
                            ) : null}
                        </div>
                    ) : null}
                </div>

                {notice ? (
                    <p role="status" className="watch-notice">
                        {notice}
                    </p>
                ) : null}
            </div>

            {items.length > 0 ? (
                <div className="watch-list" role="group" aria-label="Watched tickers">
                    {items.map((item) => {
                        const isSelected = item.symbol === selectedSymbol;

                        return (
                            <div
                                key={item.symbol}
                                className={cx("watch-item", isSelected && "is-active")}
                            >
                                <button
                                    type="button"
                                    className="watch-main-btn"
                                    aria-pressed={isSelected}
                                    onClick={() => onSelect(item.symbol)}
                                >
                                    <TickerBadge symbol={item.symbol} size={30} />
                                    <span className="watch-main">
                                        <span className="watch-sym">{item.symbol}</span>
                                        <span className="watch-name">{item.name}</span>
                                    </span>
                                </button>

                                {/* Always visible and focusable: the design reveals this on
                                    hover, which is unusable on touch and unreachable by keyboard. */}
                                <button
                                    type="button"
                                    onClick={() => onRemove(item.symbol)}
                                    aria-label={`Remove ${item.symbol} from watchlist`}
                                    className="watch-remove"
                                >
                                    <X className="od-icon" aria-hidden="true" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="watch-empty">Your watchlist is empty. Search above to add a ticker.</p>
            )}
        </aside>
    );
}

export default WatchlistSidebar;
