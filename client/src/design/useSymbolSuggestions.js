import { useCallback, useEffect, useRef, useState } from "react";
import { authenticatedClient } from "../helpers/api.js";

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

/**
 * Live symbol-search suggestions backed by `/pages/symbol-search`.
 * Shared by the header search and the Overview hero search: both differ only in
 * markup and in what they do once a symbol is picked.
 */
export function useSymbolSuggestions() {
  const debounceRef = useRef(null);
  const requestRef = useRef(0);

  const [inputValue, setInputValueState] = useState("");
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

  const query = inputValue.trim();
  const showPanel = open && query.length > 0;

  const setInputValue = useCallback((value) => {
    setInputValueState(value);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setSelectedIndex(-1);
  }, []);

  const focus = useCallback(() => {
    setOpen((current) => {
      if (current) return current;
      return inputValue.trim().length > 0;
    });
  }, [inputValue]);

  const reset = useCallback((value) => {
    setInputValueState(value);
    setError(null);
    close();
  }, [close]);

  const selected = () => (open && selectedIndex >= 0 ? options[selectedIndex] || null : null);

  function handleKeyDown(event, onPick) {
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
      onPick(options[selectedIndex].symbol);
    }
  }

  return {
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
  };
}
