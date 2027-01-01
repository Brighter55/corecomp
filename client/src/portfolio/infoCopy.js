// Plain-language explanation copy for the portfolio cards. Kept apart from the
// components so the popover and tutorial wording has one home.
export const INFO = {
  value:
    "Tracks the market value of your holdings against the selected benchmark. The dashed line is net cash invested, including contributions over time. Hover or tap the chart to inspect a date.",
  profit:
    "Total gain measured against net contributions. The percentage is the simple return on the cost basis of the holdings you still own, and the daily line compares the latest close with the prior session.",
  irr:
    "Internal rate of return, a money-weighted annualized return that accounts for the timing of contributions and withdrawals. The secondary figure is the return on current holdings only.",
  passive:
    "Estimated dividend income from your current holdings over the next twelve months, shown as a yield on current portfolio value. Growth compares the trailing year with the year before it.",
  perf:
    "Shows the gain or loss in dollars from the start of the selected range. The zero line separates gains from losses.",
  dyn:
    "Monthly total returns. Green bars are positive months and red bars are negative months. Compare overlays the benchmark month by month.",
  holdings:
    "Total return for each holding over the selected period, sorted from best to worst. Switch to the grid view for value and portfolio weight.",
};

export const TUTORIAL = {
  value:
    "How to read this chart: the green line is what your portfolio is worth, the gold line is the same cash invested in the benchmark, and the dashed line is the cash you put in. When green sits above gold, you are ahead of the benchmark.",
  perf:
    "How to read this chart: performance is portfolio value minus invested cash. A rising line means your holdings are gaining value; a flat line means they are only worth what you put in.",
  hold:
    "How to read this chart: each bar is a holding's return over the selected period. Select a ticker to open its symbol report.",
};
