import { useState } from "react";
import { companyLogoUrl } from "./companyLogoUrl.js";

// A ticker's logo, falling back to a chip with the ticker on it. Lifted out of
// the dip watchlist sidebar so the earnings tiles get the same fallback instead
// of a second copy that can drift.
//
// `size` is the rendered diameter in pixels. The logo is requested at 2x so a
// retina display gets a crisp image, which is why the sidebar's 40px badge asks
// logo.dev for an 80px file.
function TickerBadge({ symbol, size = 40 }) {
    // Rows are keyed by symbol, so tie the failure to the symbol rather than a
    // boolean: a recycled badge then clears a previous failure on its own.
    const [failedSymbol, setFailedSymbol] = useState(null);
    const logoUrl = companyLogoUrl(symbol, size * 2);

    if (logoUrl && failedSymbol !== symbol) {
        return (
            <img
                src={logoUrl}
                // The ticker is spelled out right next to this, so describing the
                // image would only make a screen reader say the symbol twice.
                alt=""
                onError={() => setFailedSymbol(symbol)}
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
