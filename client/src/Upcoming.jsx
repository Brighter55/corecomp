import LandingHeader from "./headers/LandingHeader.tsx";
import Footer from "./shared/Footer.tsx";

const versions = [
    {
        name: "Current Version",
        version: "0.12.2",
        date: "12/29/2026",
        updates: [
            "Add a Share button to the Portfolio page: copy a link that opens a read-only view of your portfolio for anyone you send it to",
            "Follow your stealth setting on the shared view: if money amounts are hidden when you share, they stay hidden for visitors, and turning stealth on or off updates the same link",
        ],
    },
    {
        name: "Version",
        version: "0.12.1",
        date: "12/29/2026",
        updates: [
            "Add stealth mode to the Portfolio page: hide every dollar amount with one eye button beside Total value, and show it again whenever you like",
            "Keep the hidden choice after a reload and across the page, including charts, holdings and the transactions list, while percentages stay visible",
        ],
    },
    {
        name: "Version",
        version: "0.12.0",
        date: "11/25/2026",
        updates: [
            "Add a Portfolio page: everything you own in one place, with what it is worth today, what you paid, and how much you have made",
            "Add a trade by entering the ticker, the date, how many shares and the price you paid, and the total is filled in for you",
            "Add dividends too, so the cash they pay counts towards your return instead of sitting outside it",
            "Add a stock split and every earlier price and share count is corrected to match, so the chart does not show a sudden crash on the day of the split",
            "Import a Robinhood activity export in one go instead of typing years of trades, with a preview of what will be added and what will be skipped before you confirm",
            "Re-import a fresh export whenever you like: trades you already imported are recognised and skipped, so nothing is counted twice",
            "Compare against the S&P 500, or pick another index or company, and switch any chart between a week, a month, a year, all time, or a range you choose yourself",
            "See profit as a share of the money you actually paid in, so adding money later does not make the return look better than it is",
            "See the income your holdings are expected to pay over the next year, based on what they pay today and how fast their dividends have been rising",
            "Keep Holdings performance to the positions you own today, so a ticker you have sold drops off",
            "Open a card's menu to see the figures behind the chart, and download them as a file you can open in Excel",
            "Read a short explanation of any chart or figure from the info icon beside it",
            "Add a trade, dividend, split or import from one Add menu in the header",
            "Use the whole page in dark mode",
        ],
    },
    {
        name: "Version",
        version: "0.11.0",
        date: "10/12/2026",
        updates: [
            "Add an Earnings Calendar page: see which companies report earnings each day, grouped into before the open, after the close, and not yet announced",
            "Switch the calendar between a weekly board and a monthly grid, and page backwards and forwards through the weeks or months",
            "Filter the calendar by market cap, or down to the popular household names, so the big reporters stand out from the hundreds of small ones",
            "Add Earnings to the Features menu in the header",
            "Show each company's logo on its earnings tile, falling back to the ticker when none is found",
        ],
    },
    {
        name: "Version",
        version: "0.10.0",
        date: "10/09/2026",
        updates: [
            "Rebuild the overview page from the new design reference, with a new hero, section headers and card styling",
            "Add Today's movers: the day's biggest movers ranked by percent change, each with a price sparkline",
            "Page through Today's movers with arrows that show as many cards as the screen fits",
            "Give the browser tab a tagline so the site is easier to find in search",
            "Fix the chart tooltip date being unreadable in light mode",
            "Abbreviate trillion-scale figures as T rather than a long run of digits",
            "Bound the retry after a failed request so it cannot loop forever",
            "Fix the page hanging on load when the session check fails",
        ],
    },
    {
        name: "Version",
        version: "0.9.0",
        date: "09/28/2026",
        updates: [
            "Add Dip Finder page: build a watchlist and chart how far each ticker has fallen below its moving average",
            "Switch the chart between the 50-day and 200-day simple moving average",
            "Colour chart columns on a green-to-red ramp so the deepest dips stand out",
            "Add a ? button beside the page title explaining the metric",
            "Show company logos in the watchlist, falling back to the ticker chip when none is found",
            "Add Dip Finder to the header navigation",
            "Share the 5 free symbol views/month across Dip Finder and single-company pages",
            "Fix the search icon drifting down into the results list",
        ],
    },
    {
        name: "Version",
        version: "0.8.1",
        date: "08/31/2026",
        updates: [
            "Hide graphs and accordion sections that have no data for the selected company",
            "Fix balance sheet and composite ratios when figures arrive as decimal strings",
            "Fix historical pricing chart so dates render in the correct order",
        ],
    },
    {
        name: "Version",
        version: "0.8.0",
        date: "08/24/2026",
        updates: [
            "Migrate data provider from Alpha Vantage to WiseSheets API (SEC EDGAR-sourced data)",
            "Switch to Google-only login",
            "Add free tier: 5 symbol views/month for anonymous users, unlimited for logged-in users",
            "Redesign landing page with \"Data you can trust\" section",
            "Align graph coverage with WiseSheets data availability",
        ],
    },
    {
        name: "Version",
        version: "0.7.0",
        date: "04/29/2026",
        updates: [
            "Full migration on frontend code and design from Material UI to Tailwind, shadcn for better UI/UX",
            "Implement dark/light theme",
            "Search bar in header",
            "Implement a close x button to replace outside-click closing on graphs.",
            "Refactor frontend code to reduce code redundancy",
        ],
    },
    {
        name: "Version",
        version: "0.6.0",
        date: "04/08/2026",
        updates: [
            "Current Ratio graph",
            "Quick Ratio graph",
            "Debt/Equity Ratio graph",
            "Return on Assets (ROA) graph",
            "Price-to-Sales (P/S) Ratio graph",
            "Price-to-Free Cash Flow (P/FCF) Ratio graph",
            "Implement collapsible graph sections",
        ],
    },
    {
        name: "Version",
        version: "0.5.0",
        date: "04/05/2026",
        updates: [
            "Cash Flow Trifecta graph",
            "Cash Flow From Financing graph",
            "Cash Flow From Investment graph",
            "Change in Inventory graph",
            "D&A graph",
            "Dividend Payout Common Stock graph",
            "Net Income Vs OCF graph",
        ],
    },
    {
        name: "Version",
        version: "0.4.0",
        date: "04/03/2026",
        updates: [
            "Cost of Revenue graph",
            "Debt Structure graph",
            "Gross Profit graph",
            "Market Cap graph",
            "Net Income from Continuing Operations graph",
            "Operating Expenses graph",
            "Retained Earnings vs Capital-Paid in graph",
            "Research & Development graph",
            "Total Assets graph"
        ],
    },
    {
        name: "Version",
        version: "0.3.0",
        date: "03/29/2026",
        updates: [
            "Beta coefficient diagram",
            "refactor codebase for performance purpose",
        ],
    },
    {
        name: "Version",
        version: "0.2.0",
        date: "03/26/2026",
        updates: [
            "EBIT graph",
            "EBITDA graph",
            "Return on Equity graph",
            "P/E ratio graph",
            "P/B ratio graph",
        ],
    },
    {
        name: "Version",
        version: "0.1.0",
        date: "03/9/2026",
        updates: ["first deployment"],
    },
]


function Upcoming() {
    return (
        <div className="min-h-screen pb-12">
            <LandingHeader />
            <div className="mx-auto max-w-6xl px-4">
                <div className="space-y-10">
                    <div className="space-y-6">
                        {versions.map((release) => (
                            <div className="space-y-2" key={release.version}>
                                <h2 className="text-2xl font-bold">
                                    {release.name}: {release.version} ({release.date})
                                </h2>
                                <div className="space-y-1">
                                    {release.updates.map((item) => (
                                        <p className="text-base" key={item}>
                                            {` - ${item}`}
                                        </p>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <Footer />
                </div>
            </div>
        </div>
    )
}

export default Upcoming;