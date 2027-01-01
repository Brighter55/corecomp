import { useEffect, useRef, useState } from "react";
import { Icon } from "./Common.jsx";

export default function ShareMenu({ onShare }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const itemRef = useRef(null);
  const focusOnOpenRef = useRef(false);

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

  useEffect(() => {
    if (!open || !focusOnOpenRef.current) return;
    focusOnOpenRef.current = false;
    itemRef.current?.focus();
  }, [open]);

  function choose() {
    setOpen(false);
    onShare();
  }

  return (
    <div className="pf-card-menu" ref={rootRef}>
      <button
        className="icon-btn"
        id="share-menu-btn"
        type="button"
        ref={toggleRef}
        aria-label="More portfolio actions"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="share-menu-list"
        title="More actions"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          focusOnOpenRef.current = true;
          setOpen(true);
        }}
      >
        <Icon name="dots" />
      </button>
      <div
        className="menu-panel pf-menu"
        id="share-menu-list"
        role="menu"
        aria-label="Portfolio actions"
        hidden={!open}
      >
        <button
          className="menu-item"
          id="share-portfolio-btn"
          type="button"
          role="menuitem"
          ref={itemRef}
          onClick={choose}
        >
          <Icon name="share" />
          <span>
            <span>Share portfolio</span>
            <small>Copy a link to this portfolio</small>
          </span>
        </button>
      </div>
    </div>
  );
}
