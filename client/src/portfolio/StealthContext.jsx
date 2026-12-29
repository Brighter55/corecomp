import { createContext, useContext, useMemo } from "react";

import { formatMoney, formatMoneyWhole, signedMoney } from "./analysisView.js";

export const STEALTH_STORAGE_KEY = "corecomp-stealth";
export const STEALTH_MASK = "\u2022\u2022\u2022\u2022\u2022\u2022";

const MONEY_PATTERN = /([+-]?\$)(\s?)(\d[\d,]*(?:\.\d+)?[kKmMbB]?)/g;

export function maskMoneyText(value) {
  if (typeof value !== "string" || !value.includes("$")) return value;
  return value.replace(
    MONEY_PATTERN,
    (_, symbol, gap) => `${symbol}${gap}${STEALTH_MASK}`,
  );
}

export function readStealth() {
  try {
    return window.localStorage.getItem(STEALTH_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function persistStealth(on) {
  try {
    window.localStorage.setItem(STEALTH_STORAGE_KEY, on ? "1" : "0");
  } catch {
    // Storage can be unavailable (private mode or blocked cookies).
  }
}

export function makeMoneyFormatters(stealth) {
  const mask = stealth ? maskMoneyText : (value) => value;
  return {
    formatMoney: (value) => mask(formatMoney(value)),
    formatMoneyWhole: (value) => mask(formatMoneyWhole(value)),
    signedMoney: (value) => mask(signedMoney(value)),
  };
}

export const StealthContext = createContext(false);

export function useMoneyFormatters() {
  const stealth = useContext(StealthContext);
  return useMemo(() => makeMoneyFormatters(stealth), [stealth]);
}
