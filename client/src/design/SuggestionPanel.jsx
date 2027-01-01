import { cx } from "./utils.js";

export default function SuggestionPanel({ id, loading, error, options, selectedIndex, onPick }) {
  return (
    <div className="search-panel" id={id} role="listbox" aria-label="Symbol suggestions">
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
                onPick(option.symbol);
              }}
            >
              <strong>{option.symbol}</strong>
              {option.name ? <span>{option.name}</span> : null}
            </button>
          ))
        : null}
    </div>
  );
}
