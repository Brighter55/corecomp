import { ChevronLeft, ChevronRight } from "lucide-react";
import { SegmentedControl } from "../../design/primitives.jsx";
import EarningsFilter from "./EarningsFilter.jsx";

const VIEWS = [
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
];

function EarningsToolbar({ view, onViewChange, filter, onFilterChange, label, onPrev, onNext }) {
    const unit = view === "monthly" ? "month" : "week";

    return (
        <div className="earn-controls">
            <div className="earn-nav">
                <button type="button" onClick={onPrev} aria-label={`Previous ${unit}`} className="round-btn">
                    <ChevronLeft className="od-icon" aria-hidden="true" />
                </button>

                <h2 className="earn-period" aria-live="polite">
                    {label}
                </h2>

                <button type="button" onClick={onNext} aria-label={`Next ${unit}`} className="round-btn">
                    <ChevronRight className="od-icon" aria-hidden="true" />
                </button>
            </div>

            <div className="earn-right">
                <EarningsFilter value={filter} onChange={onFilterChange} />
                <SegmentedControl label="Calendar view" value={view} onChange={onViewChange} options={VIEWS} />
            </div>
        </div>
    );
}

export default EarningsToolbar;
