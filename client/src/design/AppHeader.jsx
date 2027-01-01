import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Briefcase,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  House,
  Menu,
  TrendingDown,
  X,
} from "lucide-react";
import { useAuth } from "../auth/AuthProvider.jsx";
import Brand from "./Brand.jsx";
import HeaderSearch from "./HeaderSearch.jsx";
import { useSignOut } from "./useSignOut.js";
import { displayName, initialOf } from "./utils.js";

const FEATURES = [
  { to: "/overview", label: "Overview", desc: "Search a symbol and see today's movers", Icon: House },
  { to: "/dip", label: "Dip Finder", desc: "Find tickers trading below their moving average", Icon: TrendingDown },
  { to: "/earnings", label: "Earnings Calendar", desc: "Who reports before the open, after the close, or TBA", Icon: CalendarDays },
  { to: "/portfolio", label: "Portfolio", desc: "Track holdings, profit, and share a read-only view", Icon: Briefcase },
];

const SHEET_LINKS = [
  { to: "/overview", label: "Overview" },
  { to: "/dip", label: "Dip Finder" },
  { to: "/earnings", label: "Earnings Calendar" },
  { to: "/portfolio", label: "Portfolio" },
  { to: "/upcoming", label: "Upcoming" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

function isCurrent(pathname, to) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

export default function AppHeader() {
  const location = useLocation();
  const { user, loading } = useAuth();
  const signOut = useSignOut();

  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const menuWrapRef = useRef(null);
  const menuBtnRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onPointerDown(event) {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target)) setMenuOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        if (menuBtnRef.current) menuBtnRef.current.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setSheetOpen(false);
        if (toggleRef.current) toggleRef.current.focus();
      }
    }
    function onResize() {
      if (window.innerWidth > 900) setSheetOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [sheetOpen]);

  const name = displayName(user);
  const closeSheet = () => setSheetOpen(false);

  async function handleSignOut() {
    setSheetOpen(false);
    await signOut();
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="app-header">
        <div className="app-container header-inner">
          <Brand to="/overview" />

          <HeaderSearch />

          <div className="features-menu" ref={menuWrapRef}>
            <button
              ref={menuBtnRef}
              className="features-btn"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="cc-features-panel"
              onClick={() => setMenuOpen((open) => !open)}
            >
              Features
              <ChevronDown className="od-icon chev" aria-hidden="true" />
            </button>
            <div className="menu-panel" id="cc-features-panel" hidden={!menuOpen}>
              <div className="menu-label">Workspace</div>
              {FEATURES.map((item) => {
                const IconComponent = item.Icon;
                return (
                  <Link
                    key={item.to}
                    className="menu-item"
                    to={item.to}
                    aria-current={isCurrent(location.pathname, item.to) ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <IconComponent className="od-icon" aria-hidden="true" />
                    <span>
                      <span>{item.label}</span>
                      <small>{item.desc}</small>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="header-actions">
            {!loading && (user ? (
              <div className="header-auth">
                <Link className="header-account" to="/account" aria-label={`Account, signed in as ${name}`}>
                  <span className="avatar" aria-hidden="true">{initialOf(name)}</span>
                </Link>
                <button className="btn btn-danger btn-sm" type="button" onClick={handleSignOut}>
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="header-auth">
                <Link className="btn btn-primary btn-sm" to="/login">Sign In</Link>
              </div>
            ))}
            <button
              ref={toggleRef}
              className="nav-toggle"
              type="button"
              aria-label={sheetOpen ? "Close menu" : "Open menu"}
              aria-expanded={sheetOpen}
              aria-controls="cc-mobile-sheet"
              onClick={() => setSheetOpen((open) => !open)}
            >
              {sheetOpen ? <X className="od-icon" aria-hidden="true" /> : <Menu className="od-icon" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <div className="mobile-sheet" id="cc-mobile-sheet" hidden={!sheetOpen}>
        <HeaderSearch onNavigate={closeSheet} />
        <nav className="sheet-links" aria-label="Mobile">
          {SHEET_LINKS.map((link) =>
            link.href ? (
              <a key={link.href} className="sheet-link" href={link.href} onClick={closeSheet}>
                {link.label}
                <ChevronRight className="od-icon" aria-hidden="true" />
              </a>
            ) : (
              <Link key={link.to} className="sheet-link" to={link.to} onClick={closeSheet}>
                {link.label}
                <ChevronRight className="od-icon" aria-hidden="true" />
              </Link>
            ),
          )}
        </nav>
        {!loading && (user ? (
          <div className="sheet-account">
            <div className="sheet-account-card">
              <span className="avatar" aria-hidden="true">{initialOf(name)}</span>
              <span className="sheet-account-meta">
                <span className="sheet-account-name">{name || "Account"}</span>
                {user.email ? <span className="sheet-account-email">{user.email}</span> : null}
              </span>
            </div>
            <Link className="btn btn-secondary btn-lg btn-block" to="/account" onClick={closeSheet}>
              Account
            </Link>
            <button className="btn btn-danger btn-lg btn-block" type="button" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        ) : (
          <div className="sheet-auth">
            <Link className="btn btn-primary btn-lg btn-block" to="/login" onClick={closeSheet}>
              Sign In
            </Link>
          </div>
        ))}
        <p className="sheet-note">Every core detail of a company, in simple graphs.</p>
      </div>
    </>
  );
}
