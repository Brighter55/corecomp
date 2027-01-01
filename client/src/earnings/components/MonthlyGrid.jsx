import EarningsTile from "./EarningsTile.jsx";
import { cx } from "../../design/utils.js";
import { dayOfMonth, flattenTiles, isSameMonth, weekdayHeaders } from "../earningsWindow.js";

// A real day can hold hundreds of symbols and the feed carries no signal to
// rank them, so a cell renders the first few and counts the rest. Alphabetical
// is the only honest order and it is the server's to give.
const CELL_LIMIT = 6;

function MonthCell({ iso, day, inMonth }) {
    const tiles = flattenTiles(day);
    const visible = tiles.slice(0, CELL_LIMIT);
    const overflow = tiles.length - visible.length;

    return (
        <div
            data-testid="month-cell"
            data-date={iso}
            className={cx("month-cell", !inMonth && "is-out")}
        >
            <span className="month-num">{dayOfMonth(iso)}</span>

            {tiles.length > 0 ? (
                <>
                    <div className="month-earns">
                        {visible.map((tile) => (
                            <EarningsTile key={tile.symbol} tile={tile} variant="monthly" />
                        ))}
                    </div>
                    {overflow > 0 ? (
                        <p data-testid="month-overflow" className="month-overflow">
                            +{overflow} more
                        </p>
                    ) : null}
                </>
            ) : null}
        </div>
    );
}

function MonthlyGrid({ cells, daysByDate, monthAnchor }) {
    return (
        <div
            className="month-scroll"
            tabIndex={0}
            role="region"
            aria-label="Monthly earnings grid, scroll horizontally to see all days"
        >
            <div className="month-grid">
                {weekdayHeaders().map((label) => (
                    <div key={label} className="month-dow">
                        {label}
                    </div>
                ))}
                {cells.map((iso) => (
                    <MonthCell
                        key={iso}
                        iso={iso}
                        day={daysByDate.get(iso)}
                        inMonth={isSameMonth(iso, monthAnchor)}
                    />
                ))}
            </div>
        </div>
    );
}

export default MonthlyGrid;
