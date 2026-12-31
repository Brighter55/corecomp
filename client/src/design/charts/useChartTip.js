import { useCallback, useState } from "react";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function useChartTip() {
  const [tip, setTip] = useState(null);

  const show = useCallback((title, rows, x, y) => {
    if (typeof window === "undefined") return;
    setTip({
      title,
      rows,
      x: clamp(x, 90, window.innerWidth - 90),
      y: Math.max(70, y),
    });
  }, []);

  const hide = useCallback(() => setTip(null), []);

  return { show, hide, tip };
}
