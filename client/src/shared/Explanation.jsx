import { useEffect, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";

/**
 * Info button with a popover that explains a chart or figure.
 * Uses the design system's `.info-btn` + `.info-pop`; the explanation content
 * keeps its authored markup and is styled inside `.explanation`.
 */
function Explanation({ explanation, label = "Show explanation" }) {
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
    <div className="info-wrap" ref={wrapRef}>
      <button
        type="button"
        className="info-btn"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <CircleHelp aria-hidden="true" />
      </button>
      {open ? (
        <div className="info-pop" role="dialog" aria-label={label}>
          <div className="explanation">{explanation}</div>
        </div>
      ) : null}
    </div>
  );
}

export default Explanation;
