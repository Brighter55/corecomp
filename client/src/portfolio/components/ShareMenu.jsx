import { useEffect, useRef, useState } from "react";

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
    <div className="share-menu" ref={rootRef}>
      <button
        className="share-menu-btn"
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
        <svg className="od-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      <div
        className="share-menu-list"
        id="share-menu-list"
        role="menu"
        aria-label="Portfolio actions"
        hidden={!open}
      >
        <button
          className="share-menu-item"
          id="share-portfolio-btn"
          type="button"
          role="menuitem"
          ref={itemRef}
          onClick={choose}
        >
          <span className="share-menu-ico" aria-hidden="true">
            <svg className="od-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="m8.59 13.51 6.83 3.98" />
              <path d="m15.41 6.51-6.82 3.98" />
            </svg>
          </span>
          <span className="share-menu-text">
            <strong>Share portfolio</strong>
            <small>Copy a link to this portfolio</small>
          </span>
        </button>
      </div>
    </div>
  );
}
