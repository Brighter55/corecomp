import { useEffect, useId, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import SuggestionPanel from "./SuggestionPanel.jsx";
import { useSymbolSuggestions } from "./useSymbolSuggestions.js";
import { cx } from "./utils.js";

export default function HeaderSearch({ className, onNavigate }) {
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef(null);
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
    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [close]);

  function go(symbol) {
    const trimmed = String(symbol || "").trim().toUpperCase();
    if (!trimmed) return;
    reset(trimmed);
    navigate(`/overview/${encodeURIComponent(trimmed)}`);
    if (onNavigate) onNavigate();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const chosen = selected();
    go(chosen ? chosen.symbol : inputValue);
  }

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
        onChange={(event) => setInputValue(event.target.value)}
        onFocus={focus}
        onKeyDown={(event) => handleKeyDown(event, go)}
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
        <SuggestionPanel
          id={listId}
          loading={loading}
          error={error}
          options={options}
          selectedIndex={selectedIndex}
          onPick={go}
        />
      ) : null}
    </form>
  );
}
