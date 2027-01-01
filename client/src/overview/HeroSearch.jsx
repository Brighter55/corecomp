import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import SuggestionPanel from "../design/SuggestionPanel.jsx";
import { useSymbolSuggestions } from "../design/useSymbolSuggestions.js";

export default function HeroSearch() {
  const navigate = useNavigate();
  const listId = useId();
  const rootRef = useRef(null);
  const [message, setMessage] = useState("");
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
    if (!trimmed) {
      setMessage("Enter a ticker symbol first, like IBM or AAPL.");
      return;
    }
    setMessage("");
    reset(trimmed);
    navigate(`/overview/${encodeURIComponent(trimmed)}`);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const chosen = selected();
    go(chosen ? chosen.symbol : inputValue);
  }

  return (
    <>
      <form ref={rootRef} className="ov-search" role="search" noValidate onSubmit={handleSubmit}>
        <Search className="od-icon search-icon" aria-hidden="true" />
        <input
          id="ov-q"
          type="text"
          name="s"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value);
            setMessage("");
          }}
          onFocus={focus}
          onKeyDown={(event) => handleKeyDown(event, go)}
          placeholder="Symbol"
          aria-label="Search a ticker symbol"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPanel}
          aria-controls={showPanel ? listId : undefined}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck="false"
        />
        <button className="btn btn-primary" type="submit">Search</button>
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
      <p className="ov-hero-search-msg" id="ov-msg" aria-live="polite">{message}</p>
    </>
  );
}
