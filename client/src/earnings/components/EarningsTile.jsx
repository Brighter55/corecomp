import { Link } from "react-router-dom";
import TickerBadge from "../../shared/TickerBadge.jsx";

// The feed carries no ranking, so the estimate is the only extra field and it
// rides in the native tooltip rather than a card of its own.
function tileTooltip(tile) {
    const parts = [];

    if (tile.name) {
        parts.push(tile.name);
    }

    if (tile.estimate !== null && tile.estimate !== undefined) {
        parts.push(`Est. EPS ${tile.estimate}`);
    }

    return parts.length > 0 ? parts.join(" \u00b7 ") : undefined;
}

function EarningsTile({ tile, variant = "weekly" }) {
    const monthly = variant === "monthly";

    return (
        <Link
            to={`/overview/${encodeURIComponent(tile.symbol)}`}
            data-testid="earnings-tile"
            title={tileTooltip(tile)}
            aria-label={`${tile.symbol}${tile.name ? `, ${tile.name}` : ""}. Open symbol report.`}
            className={monthly ? "month-earn" : "earn-tile"}
        >
            <TickerBadge symbol={tile.symbol} size={monthly ? 36 : 40} />
            <span className={monthly ? "month-earn-sym" : "earn-tile-sym"}>{tile.symbol}</span>
        </Link>
    );
}

export default EarningsTile;
