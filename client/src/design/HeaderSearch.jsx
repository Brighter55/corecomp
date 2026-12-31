import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { authenticatedClient } from "../helpers/api.js";
import { cx } from "./utils.js";

const DEBOUNCE_MS = 300;

function normalizeSuggestion(option) {
  if (!option || typeof option !== "object") return null;
  const symbol = typeof option.symbol === "string" ? option.symbol.trim() : "";
  if (!symbol) return null;
  return {
    ...option,
    symbol,
    name: typeof option.name === "string" ? option.name : "",
  };
}

export default function HeaderSearch({ className, onNavigate }) {
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef(null);
  const debounceRef = useRef(null);
  const requestRef = useRef(0);

  const [inputValue, setInputValue] = useState("");
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  useEffect(() => {
    const query = inputValue.trim();
    if (!query) {
      requestRef.current += 1;
      setOptions([]);
      setLoading(false);
      setError(null);
      setSelectedIndex(-1);
      return undefined;
    }

    setError(null);
    setLoading(true);
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    debounceRef.current = window.setTimeout(async () => {
      try {
        const response = await authenticatedClient({
          endpoint: "/pages/symbol-search",
          payload: { symbol: query },
        });
        const data = await response.json();
        if (requestRef.current !== requestId) return;

        if (!response.ok) {
          const detail = data && typeof data === "object" ? data.detail : null;
          setOptions([]);
          setSelectedIndex(-1);
          setError(
            detail === "quota_exceeded"
              ? "Free search limit reached — sign in to continue."
              : "Search unavailable right now. Try again.",
          );
          return;
        }

        setOptions(Array.isArray(data) ? data.map(normalizeSuggestion).filter(Boolean) : []);
        setSelectedIndex(-1);
      } catch {
        if (requestRef.current === requestId) {
          setOptions([]);
          setSelectedIndex(-1);
          setError("Search unavailable right now. Try again.");
        }
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [inputValue]);

  useEffect(() => {
    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function close() {
    setOpen(false);
    setSelectedIndex(-1);
  }

  function go(symbol) {
    const trimmed = String(symbol || "").trim().toUpperCase();
    if (!trimmed) return;
    setInputValue(trimmed);
    setError(null);
    close();
    navigate(`/overview/${encodeURIComponent(trimmed)}`);
    if (onNavigate) onNavigate();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const chosen = open && selectedIndex >= 0 ? options[selectedIndex] : null;
    go(chosen ? chosen.symbol : inputValue);
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (!options.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setSelectedIndex((index) => (index < 0 ? 0 : (index + 1) % options.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setSelectedIndex((index) => (index < 0 ? options.length - 1 : (index - 1 + options.length) % options.length));
    } else if (event.key === "Enter" && open && selectedIndex >= 0 && options[selectedIndex]) {
      event.preventDefault();
      go(options[selectedIndex].symbol);
    }
  }

  const query = inputValue.trim();
  const showPanel = open && query.length > 0;

  return (
    <form
      ref={rootRef}
      className={cx("header-search", className)}
      role="search"
      onSubmit={handleSubmit}
    >
      <Search className="od-icon search-icon" aria-hidden="true" />
      <input
        type="text"
        value={inputValue}
        onChange={(event) => {
          setInputValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          if (query) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder="Search markets..."
        aria-label="Search markets"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPanel}
        aria-controls={showPanel ? listId : undefined}
        autoComplete="off"
        spellCheck="false"
      />
      {showPanel ? (
        <div className="search-panel" id={listId} role="listbox" aria-label="Symbol suggestions">
          {loading ? <div className="search-msg">Searching markets...</div> : null}
          {!loading && error ? <div className="search-msg search-msg--error">{error}</div> : null}
          {!loading && !error && options.length === 0 ? (
            <div className="search-msg">No matching symbols found.</div>
          ) : null}
          {!loading && !error
            ? options.map((option, index) => (
                <button
                  key={`${option.symbol}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === selectedIndex}
                  className={cx("search-result", index === selectedIndex && "is-active")}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    go(option.symbol);
                  }}
                >
                  <strong>{option.symbol}</strong>
                  {option.name ? <span>{option.name}</span> : null}
                </button>
              ))
            : null}
        </div>
      ) : null}
    </form>
  );
}
