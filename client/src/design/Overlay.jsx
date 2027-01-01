import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "./primitives.jsx";
import { cx } from "./utils.js";

function syncDialog(dialog, open) {
  if (!dialog) return;
  if (open) {
    if (dialog.open) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  } else if (dialog.open) {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }
}

function useDialogRef(open) {
  const ref = useRef(null);
  useEffect(() => {
    syncDialog(ref.current, open);
  }, [open]);
  return ref;
}

export function Modal({ open, onClose, title, description, children, actions, wide = false, className }) {
  const ref = useDialogRef(open);

  return (
    <dialog
      ref={ref}
      className={cx("modal", wide && "modal--wide", className)}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-head">
        <div>
          <h2 className="modal-title">{title}</h2>
          {description ? <p className="modal-desc">{description}</p> : null}
        </div>
        <IconButton label="Close" onClick={onClose}>
          <X className="od-icon" aria-hidden="true" />
        </IconButton>
      </div>
      {children ? <div className="modal-body">{children}</div> : null}
      {actions ? <div className="modal-actions">{actions}</div> : null}
    </dialog>
  );
}

export function Drawer({ open, onClose, title, meta, actions, children, className }) {
  const ref = useDialogRef(open);

  return (
    <dialog
      ref={ref}
      className={cx("drawer", className)}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="drawer-inner">
        <div className="card-head">
          <div>
            <h2 className="drawer-title">{title}</h2>
            {meta ? <p className="drawer-meta">{meta}</p> : null}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X className="od-icon" aria-hidden="true" />
          </IconButton>
        </div>
        {actions ? <div className="drawer-actions">{actions}</div> : null}
        {children}
      </div>
    </dialog>
  );
}
