import { Link } from "react-router-dom";

export function BrandMark({ markClass = "brand-mark", bgClass = "brand-mark-bg", barClass = "brand-mark-bar" }) {
  return (
    <svg className={markClass} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect className={bgClass} width="32" height="32" rx="9" />
      <rect className={barClass} x="7.5" y="17" width="4" height="7.5" rx="2" />
      <rect className={barClass} x="14" y="12" width="4" height="12.5" rx="2" />
      <rect className={barClass} x="20.5" y="7.5" width="4" height="17" rx="2" />
    </svg>
  );
}

export default function Brand({
  to = "/",
  linkClass = "brand",
  nameClass = "brand-name",
  markClass,
  bgClass,
  barClass,
  onClick,
}) {
  return (
    <Link className={linkClass} to={to} aria-label="CoreComp home" onClick={onClick}>
      <BrandMark markClass={markClass} bgClass={bgClass} barClass={barClass} />
      <span className={nameClass}>CoreComp</span>
    </Link>
  );
}
