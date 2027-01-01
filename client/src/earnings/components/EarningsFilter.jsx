import { useEffect, useRef, useState } from "react";
import { Check, Filter } from "lucide-react";
import { cx } from "../../design/utils.js";
import { FILTERS } from "../earningsFilter.js";

// The filter button and its menu. The trigger reads as a sibling of the week
// arrows (`.round-btn`), fills while a filter is on, and the menu keeps the
// single-select radio semantics the page has always used.
function EarningsFilter({ value, onChange }) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const buttonRef = useRef(null);
    const isActive = value !== "all";

    useEffect(() => {
        if (!open) return undefined;
        function onPointerDown(event) {
            if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
        }
        function onKeyDown(event) {
            if (event.key === "Escape") {
                setOpen(false);
                if (buttonRef.current) buttonRef.current.focus();
            }
        }
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <div className="filter-wrap" ref={wrapRef}>
            <button
                ref={buttonRef}
                type="button"
                className={cx("round-btn filter-btn", isActive && "is-active")}
                aria-label={isActive ? "Filter stocks, 1 active" : "Filter stocks"}
                aria-expanded={open}
                aria-controls="earn-filter-menu"
                onClick={() => setOpen((current) => !current)}
            >
                <Filter className="od-icon" aria-hidden="true" />
                {isActive ? <span className="filter-count">1</span> : null}
            </button>

            <div
                className="menu-panel filter-menu earn-menu"
                id="earn-filter-menu"
                role="radiogroup"
                aria-label="Filter stocks"
                hidden={!open}
            >
                <div className="menu-label">Stocks</div>
                {FILTERS.map((entry) => {
                    const isSelected = entry.key === value;

                    return (
                        <button
                            key={entry.key}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className="menu-item filter-opt"
                            onClick={() => {
                                onChange(entry.key);
                                setOpen(false);
                            }}
                        >
                            <span>{entry.label}</span>
                            <Check className="od-icon" aria-hidden="true" />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default EarningsFilter;
