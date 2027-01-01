import { Link } from "react-router-dom";
import { AlertTriangle, Info } from "lucide-react";
import { cx, initialOf } from "./utils.js";

export function Button({ variant = "primary", size, block = false, className, to, href, type = "button", children, ...rest }) {
  const classes = cx("btn", variant && `btn-${variant}`, size && `btn-${size}`, block && "btn-block", className);
  if (to) return <Link to={to} className={classes} {...rest}>{children}</Link>;
  if (href) return <a href={href} className={classes} {...rest}>{children}</a>;
  return <button type={type} className={classes} {...rest}>{children}</button>;
}

export function IconButton({ label, className, children, type = "button", ...rest }) {
  return (
    <button type={type} className={cx("icon-btn", className)} aria-label={label} {...rest}>
      {children}
    </button>
  );
}

export function Badge({ tone = "muted", dot = false, className, children }) {
  return (
    <span className={cx("badge", `badge-${tone}`, className)}>
      {dot ? <span className="badge-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function Chip({ children, onRemove, removeLabel = "Remove", className }) {
  return (
    <span className={cx("chip", className)}>
      {children}
      {onRemove ? (
        <button type="button" aria-label={removeLabel} onClick={onRemove}>&times;</button>
      ) : null}
    </span>
  );
}

export function Card({ className, children, ...rest }) {
  return <div className={cx("card", className)} {...rest}>{children}</div>;
}

export function NoticeBar({ tone = "warn", className, children }) {
  const Icon = tone === "info" ? Info : AlertTriangle;
  return (
    <div className={cx("notice-bar", tone === "info" && "notice-bar--info", className)} role={tone === "warn" ? "status" : undefined}>
      <Icon className="od-icon" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function SegmentedControl({ options, value, onChange, label, className }) {
  return (
    <div className={cx("seg", className)} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="seg-btn"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function RangePills({ options, value, onChange, label, className }) {
  return (
    <div className={cx("range-pills", className)} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="range-pill"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      className="toggle"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Field({ label, htmlFor, hint, error, invalid = false, className, children }) {
  return (
    <div className={cx("field", invalid && "is-invalid", className)}>
      <label className="field-label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ className, ...rest }) {
  return <input className={cx("input", className)} {...rest} />;
}

export function Select({ className, children, ...rest }) {
  return <select className={cx("select", className)} {...rest}>{children}</select>;
}

export function Monogram({ symbol, size, accent = false, className }) {
  const text = String(symbol || "").toUpperCase();
  const fontSize = size ? undefined : text.length > 4 ? 8.5 : text.length > 3 ? 10 : 12;
  return (
    <span
      className={cx("monogram", size && `monogram--${size}`, accent && "monogram--accent", className)}
      style={fontSize ? { fontSize } : undefined}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}

export function Avatar({ name, className }) {
  return <span className={cx("avatar", className)} aria-hidden="true">{initialOf(name)}</span>;
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      {title ? <strong>{title}</strong> : null}
      {children}
    </div>
  );
}
