import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  chevronRight: '<path d="M9 6l6 6-6 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3.5 3.5l17 17"/><path d="M10.6 5.8A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16.6 16.6 0 0 1-3.1 3.9M6.3 7A16.4 16.4 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4.1-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  download: '<path d="M12 4v11M7.5 11.5L12 16l4.5-4.5M5 19h14"/>',
  upload: '<path d="M12 16V5M7.5 8.5L12 4l4.5 4.5M5 19h14"/>',
  share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="M8.2 10.9l7.1-3.8M8.2 13.1l7.1 3.8"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  trash: '<path d="M4 7h16M9.5 7V5h5v2M6.5 7l.9 12.2A1.8 1.8 0 0 0 9.2 21h5.6a1.8 1.8 0 0 0 1.8-1.8L17.5 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chart: '<path d="M4 19V5M4 19h16"/><path d="M8 15l3.5-4 3 2.5L19 8"/>',
  list: '<path d="M8 7h12M8 12h12M8 17h12"/><path d="M4 7h.01M4 12h.01M4 17h.01"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  trend: '<path d="M3 17l6-6 4 4 7-7"/><path d="M20 14V8h-6"/>',
  bars: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  pct: '<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.4"/><circle cx="16.5" cy="16.5" r="2.4"/>',
  income: '<path d="M12 21V9"/><path d="M12 13c0-4 2.5-7 7-7 0 4.5-2.6 7-7 7z"/><path d="M12 16c0-3-2-5.5-5.5-5.5 0 3.5 2 5.5 5.5 5.5z"/>',
  dots: '<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>',
  trade: '<path d="M7 20V4"/><path d="m3 8 4-4 4 4"/><path d="M17 4v16"/><path d="m21 16-4 4-4-4"/>',
  dividend: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
  split: '<path d="M12 3v7"/><path d="m12 10-6 6"/><path d="m12 10 6 6"/><path d="M6 16v4"/><path d="M18 16v4"/>',
  import: '<path d="M12 3v10"/><path d="m8 9 4 4 4-4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
};
const FILLED = new Set(["dots"]);

export function Icon({ name, className }) {
  return (
    <svg
      className={className ? `od-icon ${className}` : "od-icon"}
      viewBox="0 0 24 24"
      fill={FILLED.has(name) ? "currentColor" : "none"}
      stroke={FILLED.has(name) ? "none" : "currentColor"}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] || "" }}
    />
  );
}

export function Tri({ up }) {
  return (
    <svg className={`tri ${up ? "tri-up" : "tri-down"}`} viewBox="0 0 10 10" aria-hidden="true">
      <path d={up ? "M5 1.5l4 7H1z" : "M5 8.5l-4-7h8z"} fill="currentColor" />
    </svg>
  );
}

export function InfoNote({ label, text }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span className="pf-info-wrap" ref={wrapRef}>
      <button
        className="info-btn"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`About ${label}`}
        onClick={() => setOpen((value) => !value)}
      >
        ?
      </button>
      {open ? (
        <span className="info-pop" id={id} role="note">
          {text}
        </span>
      ) : null}
    </span>
  );
}

export function CardMenu({ label, onDetails, onCsv, detailsLabel = "Chart details" }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="pf-card-menu" ref={wrapRef}>
      <button
        className="icon-btn"
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="dots" />
      </button>
      {open ? (
        <div className="menu-panel pf-menu" role="menu">
          <button
            className="menu-item"
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDetails();
            }}
          >
            <Icon name="chart" />
            <span>{detailsLabel}</span>
          </button>
          {onCsv ? (
            <button
              className="menu-item"
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCsv();
              }}
            >
              <Icon name="download" />
              <span>Download CSV</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function RangeTabs({ options, value, onChange, label, customValue, onCustom }) {
  return (
    <div className="range-pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          className="range-pill"
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
      {onCustom ? (
        <button
          className="range-pill range-pill--icon"
          type="button"
          aria-pressed={value === customValue}
          aria-label="Choose a custom date range"
          title="Custom date range"
          onClick={onCustom}
        >
          <Icon name="calendar" />
        </button>
      ) : null}
    </div>
  );
}

export function Legend({ items }) {
  const visible = items.filter(Boolean);
  if (!visible.length) return null;
  return (
    <div className="pf-legend chart-legend">
      {visible.map((item) => (
        <span className="chart-legend-item" key={item.label}>
          <i
            className={item.dash ? "chart-dot chart-dot--line" : "chart-dot"}
            style={item.dash ? { color: item.color } : { background: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export function CardFoot({ onDetails, note }) {
  return (
    <div className="pf-foot">
      <button className="card-link" type="button" onClick={onDetails}>
        <Icon name="chart" />
        <span>
          View details <span aria-hidden="true">→</span>
        </span>
      </button>
      {note ? <span className="share-note">{note}</span> : null}
    </div>
  );
}

export function TutorialButton({ open, onToggle }) {
  return (
    <button className="pf-tutorial" type="button" aria-pressed={open} onClick={onToggle}>
      {open ? "Hide tutorial" : "See tutorial"}
    </button>
  );
}

export function TutorialCallout({ children }) {
  return (
    <div className="pf-callout">
      <Icon name="info" />
      <span>{children}</span>
    </div>
  );
}

export function TickerLink({ symbol, className = "holding-sym" }) {
  return (
    <Link className={className} to={`/overview/${encodeURIComponent(symbol)}`}>
      {symbol}
    </Link>
  );
}
