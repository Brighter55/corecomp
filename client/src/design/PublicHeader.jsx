import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../auth/AuthProvider.jsx";
import Brand from "./Brand.jsx";
import { useSignOut } from "./useSignOut.js";
import { displayName, initialOf } from "./utils.js";

const LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { to: "/upcoming", label: "Upcoming" },
];

export default function PublicHeader() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    document.body.style.overflow = "hidden";
    const firstLink = menuRef.current && menuRef.current.querySelector(".lp-mobile-link");
    if (firstLink) firstLink.focus({ preventScroll: true });

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        if (toggleRef.current) toggleRef.current.focus({ preventScroll: true });
      }
    }
    function onResize() {
      if (window.innerWidth > 900) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const name = displayName(user);
  const close = () => setOpen(false);

  async function handleSignOut() {
    setOpen(false);
    await signOut();
  }

  return (
    <>
      <a className="lp-skip-link" href="#main">Skip to content</a>
      <header className="lp-header" id="lp-top">
        <div className="lp-container lp-nav-wrap">
          <Brand
            linkClass="lp-brand"
            markClass="lp-brand-mark"
            bgClass="lp-brand-mark-bg"
            barClass="lp-brand-mark-bar"
            nameClass="lp-brand-name"
          />

          <nav className="lp-nav-links" aria-label="Primary">
            {LINKS.map((link) =>
              link.href ? (
                <a key={link.href} className="lp-nav-link" href={link.href}>{link.label}</a>
              ) : (
                <Link key={link.to} className="lp-nav-link" to={link.to}>{link.label}</Link>
              ),
            )}
          </nav>

          <div className="lp-nav-actions">
            {!loading && (user ? (
              <div className="lp-nav-account">
                <button
                  className="lp-btn lp-btn-primary lp-btn-sm"
                  type="button"
                  onClick={() => navigate("/overview")}
                >
                  Go to Dashboard
                </button>
                <Link
                  className="lp-account-chip"
                  to="/account"
                  title={user.email}
                  aria-label={`Signed in as ${name}${user.email ? `, ${user.email}` : ""}`}
                >
                  <span className="lp-avatar" aria-hidden="true">{initialOf(name)}</span>
                  <span className="lp-account-name">{name || "Account"}</span>
                </Link>
                <button className="lp-btn lp-btn-secondary lp-btn-sm" type="button" onClick={handleSignOut}>
                  Sign out
                </button>
              </div>
            ) : (
              <div className="lp-nav-auth">
                <Link className="lp-btn lp-btn-quiet" to="/login">Sign in</Link>
                <Link className="lp-btn lp-btn-primary" to="/login?mode=signup">Sign up</Link>
              </div>
            ))}
            <button
              ref={toggleRef}
              className="lp-nav-toggle"
              type="button"
              aria-expanded={open}
              aria-controls="lp-mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
            >
              <Menu className="od-icon lp-nav-toggle-open" aria-hidden="true" />
              <X className="od-icon lp-nav-toggle-close" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="lp-mobile-menu" id="lp-mobile-menu" ref={menuRef} hidden={!open}>
        <nav className="lp-mobile-nav" aria-label="Mobile primary">
          {LINKS.map((link) =>
            link.href ? (
              <a key={link.href} className="lp-mobile-link" href={link.href} onClick={close}>{link.label}</a>
            ) : (
              <Link key={link.to} className="lp-mobile-link" to={link.to} onClick={close}>{link.label}</Link>
            ),
          )}
        </nav>
        {!loading && (user ? (
          <div className="lp-mobile-account">
            <div className="lp-mobile-account-card">
              <span className="lp-avatar" aria-hidden="true">{initialOf(name)}</span>
              <span className="lp-account-meta">
                <span className="lp-account-name">{name || "Account"}</span>
                {user.email ? <span className="lp-account-email">{user.email}</span> : null}
              </span>
            </div>
            <button
              className="lp-btn lp-btn-primary lp-btn-lg lp-btn-block"
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/overview");
              }}
            >
              Go to Dashboard
            </button>
            <button className="lp-btn lp-btn-secondary lp-btn-lg lp-btn-block" type="button" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        ) : (
          <div className="lp-mobile-actions">
            <Link className="lp-btn lp-btn-secondary lp-btn-lg lp-btn-block" to="/login" onClick={close}>
              Sign in
            </Link>
            <Link className="lp-btn lp-btn-primary lp-btn-lg lp-btn-block" to="/login?mode=signup" onClick={close}>
              Sign up
            </Link>
          </div>
        ))}
        <p className="lp-mobile-note">Every core detail of a company, in simple graphs.</p>
      </div>
    </>
  );
}
