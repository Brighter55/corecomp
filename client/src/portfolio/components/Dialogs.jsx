import { useEffect, useRef, useState } from "react";

import { Button } from "../../design/primitives.jsx";
import { formatUnits } from "../analysisView.js";
import { fetchShareLink, importActivity, sharePortfolio } from "../portfolioApi.js";
import { Icon } from "./Common.jsx";
import Modal from "./Modal.jsx";

export function BenchmarkDialog({ open, value, options, onApply, onClose }) {
  const [selected, setSelected] = useState(value);

  useEffect(() => {
    if (open) setSelected(value);
  }, [open, value]);

  return (
    <Modal open={open} onClose={onClose} labelledBy="bench-title">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onApply(selected);
        }}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">Compare against</span>
            <h2 className="modal-title" id="bench-title">Choose a benchmark</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close benchmark picker">
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">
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
          <p className="field-hint">
            The benchmark applies to every chart on this page. These are index funds,
            not the index level itself, because the data provider serves funds.
          </p>
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Apply</Button>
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
        onSubmit={(event) => {
          event.preventDefault();
          if (from && to) onApply({ from, to });
        }}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">Date window</span>
            <h2 className="modal-title" id="custom-title">Custom date range</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close date range">
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="custom-from">From</label>
              <input
                className="input"
                id="custom-from"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="custom-to">To</label>
              <input
                className="input"
                id="custom-to"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                required
              />
            </div>
          </div>
          <p className="field-hint">
            The provider keeps five calendar years of prices. An earlier start is
            clamped to the oldest available session.
          </p>
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Apply</Button>
        </div>
      </form>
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
      <form onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Manual entry</span>
            <h2 className="modal-title" id="add-title">Add a transaction</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close transaction form">
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">
          <div className="field">
            <label className="field-label" htmlFor="tx-symbol">Symbol</label>
            <input
              className="input"
              id="tx-symbol"
              value={form.symbol}
              onChange={update("symbol")}
              placeholder="AAPL"
              autoComplete="off"
              spellCheck="false"
              required
              autoFocus
            />
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="tx-date">Date</label>
              <input
                className="input"
                id="tx-date"
                type="date"
                value={form.trade_date}
                onChange={update("trade_date")}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tx-kind">Type</label>
              <select className="select" id="tx-kind" value={form.kind} onChange={update("kind")}>
                <option value="BUY">Buy</option>
                <option value="SELL">Sell</option>
                <option value="DIVIDEND">Dividend</option>
              </select>
            </div>
          </div>

          {isDividend ? (
            <div className="field">
              <label className="field-label" htmlFor="tx-amount">Amount in dollars</label>
              <input
                className="input"
                id="tx-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={update("amount")}
                placeholder="120.00"
                required
              />
            </div>
          ) : (
            <>
              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="tx-shares">Shares</label>
                  <input
                    className="input"
                    id="tx-shares"
                    type="number"
                    min="0"
                    step="any"
                    value={form.shares}
                    onChange={update("shares")}
                    placeholder="10"
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="tx-price">Price</label>
                  <input
                    className="input"
                    id="tx-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={update("price")}
                    placeholder="121.00"
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="tx-total">
                  Total in dollars (derived from shares × price)
                </label>
                <input
                  className="input"
                  id="tx-total"
                  value={total}
                  readOnly
                  aria-readonly="true"
                  placeholder="0.00"
                />
              </div>
            </>
          )}

          <p className="field-hint">
            A buy or sell stores the exact share count and price, and the total is
            derived from them. A dividend records the cash amount directly.
          </p>
          {error ? <p className="form-summary" role="alert">{error}</p> : null}
        </div>

        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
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
      <form onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Corporate action</span>
            <h2 className="modal-title" id="split-title">Add a split</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close split form">
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">
          <div className="field">
            <label className="field-label" htmlFor="split-symbol">Symbol</label>
            <input
              className="input"
              id="split-symbol"
              value={form.symbol}
              onChange={update("symbol")}
              placeholder="AAPL"
              autoComplete="off"
              spellCheck="false"
              required
              autoFocus
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="split-date">Effective date</label>
            <input
              className="input"
              id="split-date"
              type="date"
              value={form.effective_date}
              onChange={update("effective_date")}
              required
            />
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="split-new">New shares</label>
              <input
                className="input"
                id="split-new"
                type="number"
                min="1"
                step="1"
                value={form.numerator}
                onChange={update("numerator")}
                placeholder="10"
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="split-old">Old shares</label>
              <input
                className="input"
                id="split-old"
                type="number"
                min="1"
                step="1"
                value={form.denominator}
                onChange={update("denominator")}
                placeholder="1"
                required
              />
            </div>
          </div>
          <p className="field-hint">
            A 10-for-1 split is 10 new shares for 1 old share. The ratio applies to
            every lot you held on the effective date.
          </p>
          {error ? <p className="form-summary" role="alert">{error}</p> : null}
        </div>

        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save split</Button>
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
    <Modal open={open} onClose={onClose} labelledBy="share-dialog-title">
      <div>
        <div className="modal-head">
          <div>
            <h2 className="modal-title" id="share-dialog-title">Share portfolio</h2>
            <p className="modal-desc">Share a read-only view of this portfolio.</p>
          </div>
          <button
            className="icon-btn"
            id="share-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">
          <div className="share-row">
            <div>
              <div className="share-row-title" id="share-hide-label">Hide money amounts</div>
              <div className="share-row-sub" id="share-hide-hint">
                Visitors won&rsquo;t see dollar amounts on the shared page.
              </div>
            </div>
            <button
              className="toggle"
              id="share-hide-toggle"
              type="button"
              role="switch"
              aria-checked={draftHideMoney}
              aria-labelledby="share-hide-label"
              aria-describedby="share-hide-hint"
              disabled={!ready || saving}
              onClick={toggleHideMoney}
            />
          </div>
          <div className="share-link-row">
            <label className="sr-only" htmlFor="share-link">Portfolio link</label>
            <input
              className="input"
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
              <Icon name="copy" className="share-copy-icon" />
              <Icon name="check" className="share-check-icon" />
              <span id="share-copy-label">{copied ? "Copied" : "Copy link"}</span>
            </button>
          </div>
          <p className="share-feedback" id="share-feedback" role="status" aria-live="polite">
            {feedback}
          </p>
        </div>
        <div className="modal-actions">
          <button
            className="btn btn-secondary"
            id="share-native-btn"
            type="button"
            hidden={!canNativeShare}
            onClick={nativeShare}
          >
            <Icon name="share" />
            Share…
          </button>
          <button className="btn btn-secondary" id="share-done-btn" type="button" onClick={onClose}>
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
      <div>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Broker activity</span>
            <h2 className="modal-title" id="import-title">Import activity</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close import">
            <Icon name="close" />
          </button>
        </div>

        <div className="modal-body">
          <div className="field">
            <label className="field-label" htmlFor="import-file">Activity CSV</label>
            <input
              className="input import-file"
              id="import-file"
              type="file"
              accept=".csv"
              onChange={choose}
            />
          </div>

          {busy && !preview ? <p className="field-hint">Reading the file…</p> : null}

          {preview ? (
            <div className="import-preview">
              <p>{preview.rows.length} ledger rows.</p>
              {counts.length ? (
                <p>{counts.map(([kind, count]) => `${kind} ${count}`).join(" · ")}</p>
              ) : null}
              <p>{preview.skipped} skipped.</p>
              {unresolved.length ? (
                <>
                  <p className="import-error">Unresolved splits</p>
                  <ul>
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
                  <p>Resulting positions</p>
                  <ul>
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

          {error ? <p className="form-summary" role="alert">{error}</p> : null}
        </div>

        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="button" onClick={confirm} disabled={!file || !preview || busy}>
            {busy && preview ? "Importing…" : "Confirm import"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
