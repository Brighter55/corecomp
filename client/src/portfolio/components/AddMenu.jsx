import { useEffect, useRef, useState } from "react";
import { Icon } from "./Common.jsx";

const ITEMS = [
  { action: "trade", title: "New trade", hint: "Record a buy or sell", icon: "trade" },
  { action: "dividend", title: "New dividend", hint: "Log income you received", icon: "dividend" },
  { action: "split", title: "New split", hint: "Record a stock split", icon: "split" },
  { action: "import", title: "Import a spreadsheet", hint: "CSV or Excel file", icon: "import" },
];

export default function AddMenu({ onSelect }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function closeOutside(event) {
      if (!rootRef.current || rootRef.current.contains(event.target)) return;
      setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    }
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function focusItem(index) {
    const items = listRef.current?.querySelectorAll(".menu-item");
    if (!items || !items.length) return;
    items[(index + items.length) % items.length].focus();
  }

  function onListKey(event) {
    const items = Array.from(listRef.current?.querySelectorAll(".menu-item") || []);
    if (!items.length) return;
    const index = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusItem(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusItem(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusItem(items.length - 1);
    }
  }

  function choose(action) {
    setOpen(false);
    toggleRef.current?.focus();
    onSelect(action);
  }

  return (
    <div className="pf-add-wrap" ref={rootRef}>
      <button
        className="btn btn-primary"
        type="button"
        ref={toggleRef}
        aria-label="Add to portfolio"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="add-menu-list"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          setOpen(true);
          focusItem(0);
        }}
      >
        <Icon name="plus" />
        <span>Add</span>
        <Icon name="chevron" className="chev" />
      </button>
      <div
        className="menu-panel pf-menu"
        id="add-menu-list"
        role="menu"
        aria-label="Add to portfolio"
        ref={listRef}
        hidden={!open}
        onKeyDown={onListKey}
      >
        {ITEMS.map((item) => (
          <button
            key={item.action}
            className="menu-item"
            type="button"
            role="menuitem"
            onClick={() => choose(item.action)}
          >
            <Icon name={item.icon} />
            <span>
              <span>{item.title}</span>
              <small>{item.hint}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
