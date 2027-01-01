import EarningsTile from "./EarningsTile.jsx";
import { dayLabel } from "../earningsWindow.js";

// The server sends only these three values and in this order, so a heading is
// chosen by value while the groups themselves keep the array's order. An
// unknown value degrades to its raw name rather than vanishing.
const SESSION_LABELS = {
    before_open: "Before Open",
    after_close: "After Close",
    unannounced: "Unannounced",
};

function WeeklyBoard({ cells, daysByDate }) {
    return (
        <div data-testid="weekly-board" className="week-grid" role="list">
            {cells.map((iso) => {
                const sessions = daysByDate.get(iso)?.sessions ?? [];

                return (
                    <section key={iso} aria-label={dayLabel(iso)} className="day-col" role="listitem">
                        <h3 className="day-date">{dayLabel(iso)}</h3>

                        {sessions.length === 0 ? (
                            <p className="day-empty">No earnings</p>
                        ) : (
                            /* Array order is display order; the server owns it. */
                            sessions.map((group) => (
                                <div key={group.session} className="earn-group">
                                    <h4 className="earn-group-label">
                                        {SESSION_LABELS[group.session] ?? group.session}
                                    </h4>
                                    <div className="earn-tiles">
                                        {group.tiles.map((tile) => (
                                            <EarningsTile key={tile.symbol} tile={tile} />
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                );
            })}
        </div>
    );
}

export default WeeklyBoard;
