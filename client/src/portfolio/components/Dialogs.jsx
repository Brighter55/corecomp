import { useEffect, useRef, useState } from "react";

import { formatUnits } from "../analysisView.js";
import { fetchShareLink, importActivity, sharePortfolio } from "../portfolioApi.js";
import { XIcon } from "./Common.jsx";
import Modal from "./Modal.jsx";

export function BenchmarkDialog({ open, value, options, onApply, onClose }) {
  const [selected, setSelected] = useState(value);

  useEffect(() => {
    if (open) setSelected(value);
  }, [open, value]);

  return (
    <Modal open={open} onClose={onClose} labelledBy="bench-title">
      <form
        className="modal"
        onSubmit={(event) => {
          event.preventDefault();
          onApply(selected);
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">Compare against</p>
            <h2 id="bench-title">Choose a benchmark</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close benchmark picker">
            <XIcon />
          </button>
        </div>
        <div className="check-list">
          {options.map((option) => (
            <label className="check" key={option.symbol}>
              <input
                type="radio"
                name="bench"
                value={option.symbol}
                checked={selected === option.symbol}
                onChange={() => setSelected(option.symbol)}
              />
              <span>
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </span>
            </label>
          ))}
        </div>
        <p className="modal-note">
          The benchmark applies to every chart on this page. These are index funds,
          not the index level itself, because the data provider serves funds.
        </p>
        <div className="modal-foot">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit">Apply</button>
        </div>
      </form>
    </Modal>
  );
}

export function CustomRangeDialog({ open, value, onApply, onClose }) {
  const [from, setFrom] = useState(value?.from || "");
  const [to, setTo] = useState(value?.to || "");

  useEffect(() => {
    if (open) {
      setFrom(value?.from || "");
      setTo(value?.to || "");
    }
  }, [open, value]);

  return (
    <Modal open={open} onClose={onClose} labelledBy="custom-title">
      <form
        className="modal"
        onSubmit={(event) => {
          event.preventDefault();
          if (from && to) onApply({ from, to });
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">Date window</p>
            <h2 id="custom-title">Custom date range</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close date range">
            <XIcon />
          </button>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
          <label style={{ display: "grid", gap: 6, flex: 1 }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>From</span>
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} required />
          </label>
          <label style={{ display: "grid", gap: 6, flex: 1 }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>To</span>
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} required />
          </label>
        </div>
        <p className="modal-note">
          The provider keeps five calendar years of prices. An earlier start is
          clamped to the oldest available session.
        </p>
        <div className="modal-foot">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit">Apply</button>
        </div>
      </form>
    </Modal>
  );
}

export function InfoDialog({ open, title, body, onClose }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="info-title">
      <div className="modal">
        <div className="modal-head">
          <div>
            <p className="eyebrow">About this chart</p>
            <h2 id="info-title">{title}</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close help">
            <XIcon />
          </button>
        </div>
        <p style={{ marginTop: 16, fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-soft)" }}>
          {body}
        </p>
        <div className="modal-foot">
          <button className="btn btn-primary" type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </Modal>
  );
}

const TODAY = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  symbol: "",
  trade_date: TODAY(),
  kind: "BUY",
  amount: "",
  shares: "",
  price: "",
};

const fieldStyle = { display: "grid", gap: 6 };
const labelStyle = { fontSize: 12, color: "var(--muted)" };

export function AddTransactionDialog({ open, initialKind = "BUY", onSave, onClose, error }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (open) setForm({ ...EMPTY, kind: initialKind, trade_date: TODAY() });
  }, [open, initialKind]);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const isDividend = form.kind === "DIVIDEND";
  const total =
    form.shares !== "" && form.price !== ""
      ? (Number(form.shares) * Number(form.price)).toFixed(2)
      : "";

  const submit = (event) => {
    event.preventDefault();
    onSave({
      symbol: form.symbol.trim().toUpperCase(),
      trade_date: form.trade_date,
      kind: form.kind,
      amount: isDividend ? form.amount : total,
      shares: isDividend ? null : form.shares,
      price: isDividend ? null : form.price,
    });
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="add-title">
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <p className="eyebrow">Manual entry</p>
            <h2 id="add-title">Add a transaction</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close transaction form">
            <XIcon />
          </button>
        </div>

        <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
          <label style={fieldStyle}>
            <span style={labelStyle}>Symbol</span>
            <input value={form.symbol} onChange={update("symbol")} placeholder="AAPL" required autoFocus />
          </label>
          <label style={fieldStyle}>
            <span style={labelStyle}>Date</span>
            <input type="date" value={form.trade_date} onChange={update("trade_date")} required />
          </label>
          <label style={fieldStyle}>
            <span style={labelStyle}>Type</span>
            <select value={form.kind} onChange={update("kind")}>
              <option value="BUY">Buy</option>
              <option value="SELL">Sell</option>
              <option value="DIVIDEND">Dividend</option>
            </select>
          </label>

          {isDividend ? (
            <label style={fieldStyle}>
              <span style={labelStyle}>Amount in dollars</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={update("amount")}
                placeholder="120.00"
                required
              />
            </label>
          ) : (
            <>
              <div style={{ display: "flex", gap: 12 }}>
                <label style={{ ...fieldStyle, flex: 1 }}>
                  <span style={labelStyle}>Shares</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.shares}
                    onChange={update("shares")}
                    placeholder="10"
                    required
                  />
                </label>
                <label style={{ ...fieldStyle, flex: 1 }}>
                  <span style={labelStyle}>Price</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={update("price")}
                    placeholder="121.00"
                    required
                  />
                </label>
              </div>
              <label style={fieldStyle}>
                <span style={labelStyle}>Total in dollars (derived from shares × price)</span>
                <input value={total} readOnly aria-readonly="true" placeholder="0.00" />
              </label>
            </>
          )}
        </div>

        <p className="modal-note">
          A buy or sell stores the exact share count and price, and the total is
          derived from them. A dividend records the cash amount directly.
        </p>
        {error ? (
          <p style={{ marginTop: 10, fontSize: 12.5, color: "var(--loss)" }}>{error}</p>
        ) : null}
        <div className="modal-foot">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit">Save</button>
        </div>
      </form>
    </Modal>
  );
}

const EMPTY_SPLIT = {
  symbol: "",
  effective_date: TODAY(),
  numerator: "",
  denominator: "",
};

export function SplitDialog({ open, onSave, onClose, error }) {
  const [form, setForm] = useState(EMPTY_SPLIT);

  useEffect(() => {
    if (open) setForm({ ...EMPTY_SPLIT, effective_date: TODAY() });
  }, [open]);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = (event) => {
    event.preventDefault();
    onSave({
      symbol: form.symbol.trim().toUpperCase(),
      effective_date: form.effective_date,
      numerator: Number(form.numerator),
      denominator: Number(form.denominator),
    });
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="split-title">
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <p className="eyebrow">Corporate action</p>
            <h2 id="split-title">Add a split</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close split form">
            <XIcon />
          </button>
        </div>

        <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
          <label style={fieldStyle}>
            <span style={labelStyle}>Symbol</span>
            <input value={form.symbol} onChange={update("symbol")} placeholder="AAPL" required autoFocus />
          </label>
          <label style={fieldStyle}>
            <span style={labelStyle}>Effective date</span>
            <input type="date" value={form.effective_date} onChange={update("effective_date")} required />
          </label>
          <div style={{ display: "flex", gap: 12 }}>
            <label style={{ ...fieldStyle, flex: 1 }}>
              <span style={labelStyle}>New shares</span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.numerator}
                onChange={update("numerator")}
                placeholder="10"
                required
              />
            </label>
            <label style={{ ...fieldStyle, flex: 1 }}>
              <span style={labelStyle}>Old shares</span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.denominator}
                onChange={update("denominator")}
                placeholder="1"
                required
              />
            </label>
          </div>
        </div>

        <p className="modal-note">
          A 10-for-1 split is 10 new shares for 1 old share. The ratio applies to
          every lot you held on the effective date.
        </p>
        {error ? (
          <p style={{ marginTop: 10, fontSize: 12.5, color: "var(--loss)" }}>{error}</p>
        ) : null}
        <div className="modal-foot">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit">Save split</button>
        </div>
      </form>
    </Modal>
  );
}

export function ShareDialog({ open, defaultHideMoney, onClose }) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("idle");
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [savedHideMoney, setSavedHideMoney] = useState(false);
  const [draftHideMoney, setDraftHideMoney] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);
  const copyResetRef = useRef(null);
  const feedbackResetRef = useRef(null);
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const ready = status === "ready";
  const dirty = draftHideMoney !== savedHideMoney;

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    window.clearTimeout(copyResetRef.current);
    window.clearTimeout(feedbackResetRef.current);
    setUrl("");
    setCopied(false);
    setFeedback("");
    setSaving(false);
    const initialHidden = Boolean(defaultHideMoney);
    setSavedHideMoney(initialHidden);
    setDraftHideMoney(initialHidden);
    setStatus("loading");

    async function loadLink() {
      try {
        let data = await fetchShareLink();
        if (cancelled) return;
        if (!data || !data.token) {
          data = await sharePortfolio(initialHidden);
          if (cancelled) return;
        }
        setUrl(`${window.location.origin}/portfolio/share/${data.token}`);
        const hidden = Boolean(data.hide_money);
        setSavedHideMoney(hidden);
        setDraftHideMoney(hidden);
        setStatus("ready");
      } catch {
        if (cancelled) return;
        setStatus("error");
        setFeedback("Could not create a share link.");
      }
    }

    loadLink();
    return () => {
      cancelled = true;
    };
  }, [open, defaultHideMoney]);

  useEffect(
    () => () => {
      window.clearTimeout(copyResetRef.current);
      window.clearTimeout(feedbackResetRef.current);
    },
    [],
  );

  function showCopied() {
    setCopied(true);
    setFeedback("Portfolio link copied to clipboard.");
    window.clearTimeout(copyResetRef.current);
    copyResetRef.current = window.setTimeout(() => setCopied(false), 2200);
    window.clearTimeout(feedbackResetRef.current);
    feedbackResetRef.current = window.setTimeout(() => setFeedback(""), 4000);
  }

  function toggleHideMoney() {
    window.clearTimeout(feedbackResetRef.current);
    setDraftHideMoney((value) => !value);
    setFeedback("");
  }

  async function saveShareSettings() {
    if (!dirty || saving || !ready || !url) return;
    window.clearTimeout(feedbackResetRef.current);
    setSaving(true);
    setFeedback("");
    try {
      const data = await sharePortfolio(draftHideMoney);
      const hidden = Boolean(data.hide_money);
      setSavedHideMoney(hidden);
      setDraftHideMoney(hidden);
      setFeedback("Share settings saved.");
    } catch {
      setFeedback("Could not save share settings.");
    } finally {
      setSaving(false);
    }
  }

  function fallbackCopy() {
    const input = inputRef.current;
    if (!input) return false;
    input.focus();
    input.select();
    try {
      input.setSelectionRange(0, input.value.length);
    } catch {
      // Some input states do not support selection ranges.
    }
    try {
      return typeof document.execCommand === "function" && document.execCommand("copy");
    } catch {
      return false;
    }
  }

  async function copyLink() {
    if (!url) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(url);
        showCopied();
        return;
      } catch {
        // Fall through to the selection-based copy below.
      }
    }
    if (fallbackCopy()) {
      showCopied();
      return;
    }
    setFeedback("Press Ctrl+C to copy the selected link.");
  }

  async function nativeShare() {
    try {
      await navigator.share({
        title: "My CoreComp portfolio",
        text: "Take a look at my investment portfolio on CoreComp.",
        url,
      });
    } catch (error) {
      if (error && error.name === "AbortError") return;
      setFeedback("Sharing isn't available right now - copy the link instead.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} className="share-dialog" labelledBy="share-dialog-title">
      <div className="modal share-modal">
        <div className="modal-head">
          <h2 id="share-dialog-title">Share portfolio</h2>
          <button
            className="icon-btn share-close"
            id="share-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <XIcon />
          </button>
        </div>
        <p className="modal-note">Share a read-only view of this portfolio.</p>
        <button
          className={"share-option" + (draftHideMoney ? " is-on" : "")}
          id="share-hide-toggle"
          type="button"
          role="switch"
          aria-checked={draftHideMoney}
          aria-labelledby="share-hide-label"
          aria-describedby="share-hide-hint"
          disabled={!ready || saving}
          onClick={toggleHideMoney}
        >
          <span className="share-option-text">
            <strong id="share-hide-label">Hide money amounts</strong>
            <small id="share-hide-hint">Visitors won't see dollar amounts on the shared page.</small>
          </span>
          <span className="share-switch" aria-hidden="true">
            <span className="share-switch-knob" />
          </span>
        </button>
        <div className="share-link-row">
          <label className="sr-only" htmlFor="share-link">Portfolio link</label>
          <input
            className="share-link-input"
            id="share-link"
            type="text"
            readOnly
            ref={inputRef}
            value={url}
            placeholder={status === "loading" ? "Creating link…" : ""}
          />
          <button
            className={"btn btn-primary share-copy-btn" + (copied ? " is-copied" : "")}
            id="share-copy-btn"
            type="button"
            onClick={copyLink}
            disabled={!url || dirty}
            title={dirty ? "Save your changes before copying the link" : undefined}
          >
            <svg className="od-icon share-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="8" y="8" width="12" height="12" rx="2" />
              <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
            </svg>
            <svg className="od-icon share-check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
            <span id="share-copy-label">{copied ? "Copied" : "Copy link"}</span>
          </button>
        </div>
        <p className="share-feedback" id="share-feedback" role="status" aria-live="polite">
          {feedback}
        </p>
        <div className="modal-foot">
          <button
            className="btn btn-ghost"
            id="share-native-btn"
            type="button"
            hidden={!canNativeShare}
            onClick={nativeShare}
          >
            <svg className="od-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="m8.59 13.51 6.83 3.98" />
              <path d="m15.41 6.51-6.82 3.98" />
            </svg>
            Share…
          </button>
          <button className="btn btn-ghost" id="share-done-btn" type="button" onClick={onClose}>
            Done
          </button>
          <button
            className="btn btn-primary"
            id="share-save-btn"
            type="button"
            onClick={saveShareSettings}
            disabled={!ready || saving || !dirty}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ImportDialog({ open, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFile(null);
      setPreview(null);
      setError("");
      setBusy(false);
    }
  }, [open]);

  async function choose(event) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    setFile(chosen);
    setPreview(null);
    setError("");
    setBusy(true);
    try {
      setPreview(await importActivity(chosen, { dryRun: true }));
    } catch (err) {
      setError(err.message || "Could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      await importActivity(file, { dryRun: false });
      onImported();
    } catch (err) {
      setError(err.message || "Could not import that file.");
    } finally {
      setBusy(false);
    }
  }

  const counts = preview
    ? Object.entries(preview.counts || {}).filter(([, count]) => count > 0)
    : [];
  const unresolved = preview?.unresolved_splits || [];
  const positions = Object.entries(preview?.positions || {});

  return (
    <Modal open={open} onClose={onClose} labelledBy="import-title">
      <div className="modal">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Broker activity</p>
            <h2 id="import-title">Import activity</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close import">
            <XIcon />
          </button>
        </div>

        <label style={{ ...fieldStyle, marginTop: 16 }}>
          <span style={labelStyle}>Activity CSV</span>
          <input type="file" accept=".csv" onChange={choose} />
        </label>

        {busy && !preview ? (
          <p className="modal-note">Reading the file…</p>
        ) : null}

        {preview ? (
          <div style={{ marginTop: 14, fontSize: 12.5, lineHeight: 1.65, color: "var(--ink-soft)" }}>
            <p>{preview.rows.length} ledger rows.</p>
            {counts.length ? (
              <p>{counts.map(([kind, count]) => `${kind} ${count}`).join(" · ")}</p>
            ) : null}
            <p>{preview.skipped} skipped.</p>
            {unresolved.length ? (
              <>
                <p style={{ marginTop: 8, color: "var(--loss)" }}>Unresolved splits</p>
                <ul style={{ margin: "2px 0 0", paddingLeft: 18 }}>
                  {unresolved.map((split) => (
                    <li key={`${split.symbol}-${split.trade_date}`}>
                      {split.symbol} on {split.trade_date}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {positions.length ? (
              <>
                <p style={{ marginTop: 8 }}>Resulting positions</p>
                <ul style={{ margin: "2px 0 0", paddingLeft: 18 }}>
                  {positions.map(([symbol, units]) => (
                    <li key={symbol}>
                      {symbol} {formatUnits(units)} units
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <p style={{ marginTop: 10, fontSize: 12.5, color: "var(--loss)" }}>{error}</p>
        ) : null}
        <div className="modal-foot">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            type="button"
            onClick={confirm}
            disabled={!file || !preview || busy}
          >
            {busy && preview ? "Importing…" : "Confirm import"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
