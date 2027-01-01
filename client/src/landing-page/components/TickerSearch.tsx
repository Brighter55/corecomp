import { useEffect, useId, useRef } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import SuggestionPanel from "../../design/SuggestionPanel.jsx";
import { useSymbolSuggestions } from "../../design/useSymbolSuggestions.js";

export default function TickerSearch() {
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const {
    inputValue,
    setInputValue,
    showPanel,
    options,
    loading,
    error,
    selectedIndex,
    close,
    focus,
    reset,
    selected,
    handleKeyDown,
  } = useSymbolSuggestions();

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [close]);

  function go(symbol: string) {
    const trimmed = String(symbol || "").trim().toUpperCase();
    if (!trimmed) return;
    reset(trimmed);
    navigate(`/overview/${encodeURIComponent(trimmed)}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = selected();
    go(chosen ? chosen.symbol : inputValue);
  }

  return (
    <form
      ref={rootRef}
      className="ticker-search"
      role="search"
      onSubmit={handleSubmit}
      noValidate
    >
      <label className="ticker-label" htmlFor="landing-ticker-input">Search any ticker</label>
      <div className="search-control">
        <span className="search-field">
          <Search className="od-icon icon-18 search-icon" aria-hidden="true" />
          <input
            className="search-input"
            id="landing-ticker-input"
            name="ticker"
            type="text"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onFocus={focus}
            onKeyDown={(event) => handleKeyDown(event, go)}
            placeholder="e.g. IBM"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            maxLength={40}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showPanel}
            aria-controls={showPanel ? listId : undefined}
          />
          {showPanel ? (
            <SuggestionPanel
              id={listId}
              loading={loading}
              error={error}
              options={options}
              selectedIndex={selectedIndex}
              onPick={go}
            />
          ) : null}
        </span>
        <button className="btn btn-primary" type="submit">Search</button>
      </div>
    </form>
  );
}
