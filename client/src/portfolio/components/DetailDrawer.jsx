import { Icon } from "./Common.jsx";
import Modal from "./Modal.jsx";

export default function DetailDrawer({ open, title, kicker, subtitle, columns, rows, onCsv, onClose }) {
  return (
    <Modal open={open} onClose={onClose} className="drawer" labelledBy="drawer-title">
      <div className="drawer-inner">
        <div className="modal-head">
          <div>
            <span className="eyebrow">{kicker}</span>
            <h2 className="drawer-title" id="drawer-title">{title}</h2>
            {subtitle ? <p className="drawer-meta">{subtitle}</p> : null}
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close details">
            <Icon name="close" />
          </button>
        </div>
        {onCsv ? (
          <div className="drawer-actions">
            <button className="btn btn-secondary btn-sm" type="button" onClick={onCsv}>
              <Icon name="download" />
              Download CSV
            </button>
          </div>
        ) : null}
        <div className="drawer-body table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className={column.num ? "num" : undefined}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {columns.map((column) => (
                    <td key={column.key} className={column.num ? "num" : undefined}>
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
