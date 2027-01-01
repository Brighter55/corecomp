import { createPortal } from "react-dom";

export default function ChartTip({ tip }) {
  if (!tip) return null;
  return createPortal(
    <div className="cc-tip is-visible" aria-hidden="true" style={{ left: tip.x, top: tip.y }}>
      <strong>{tip.title}</strong>
      {tip.rows.map((row, index) => (
        <span key={index} style={{ display: "block", color: "#c7d0d8" }}>
          {row.color ? <i className="cc-tip-dot" style={{ background: row.color }} /> : null}
          {row.label} {row.value}
        </span>
      ))}
    </div>,
    document.body,
  );
}
