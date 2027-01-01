import { useState } from "react";
import { companyLogoUrl } from "./companyLogoUrl.js";

// Candidate logo URLs, tried in order. Share-class tickers such as AKO.A have
// no logo under the dotted form at logo.dev, but the dash form (AKO-A) resolves.
function logoSources(symbol, size) {
    const sources = [];
    const add = (value) => {
        if (value && !sources.includes(value)) {
            sources.push(value);
        }
    };

    add(companyLogoUrl(symbol, size * 2));
    if (String(symbol).includes(".")) {
        add(companyLogoUrl(String(symbol).replace(/\./g, "-"), size * 2));
    }

    return sources;
}

// A ticker's logo, falling back to a chip with the ticker on it. Shared by the
// dip watchlist, earnings tiles and symbol chart cards so the fallback chain
// lives in one place.
//
// `size` is the rendered diameter in pixels. The logo is requested at 2x so a
// retina display gets a crisp image, which is why a 40px badge asks logo.dev
// for an 80px file.
function TickerBadge({ symbol, size = 40 }) {
    // Tie the failure count to the symbol rather than a bare number: a recycled
    // badge then starts fresh for a new symbol.
    const [failure, setFailure] = useState({ symbol: null, count: 0 });
    const failedCount = failure.symbol === symbol ? failure.count : 0;
    const sources = logoSources(symbol, size);
    const src = sources[failedCount];

    if (src) {
        return (
            <img
                key={src}
                src={src}
                // The ticker is spelled out right next to this, so describing the
                // image would only make a screen reader say the symbol twice.
                alt=""
                onError={() => setFailure({ symbol, count: failedCount + 1 })}
                style={{ width: size, height: size }}
                className="ticker-logo"
            />
        );
    }

    return (
        <span
            data-testid="ticker-chip"
            style={{
                width: size,
                height: size,
                fontSize: Math.max(10, Math.round(size * 0.3)),
            }}
            className="ticker-chip"
        >
            {symbol}
        </span>
    );
}

export default TickerBadge;
