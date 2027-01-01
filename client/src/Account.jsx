import { Star } from "lucide-react";
import { useAuth } from "./auth/AuthProvider.jsx";
import AppHeader from "./design/AppHeader.jsx";
import AppFooter from "./design/AppFooter.jsx";
import { Button } from "./design/primitives.jsx";
import { useSignOut } from "./design/useSignOut.js";
import { displayName, initialOf } from "./design/utils.js";
import "./account.css";

function Account() {
  const { user } = useAuth();
  const signOut = useSignOut();

  return (
    <>
      <AppHeader />
      <main id="main" className="app-main">
        <div className="app-container">
          <div className="account-wrap">
            {user ? (
              <>
                <div className="account-head">
                  <span className="avatar" aria-hidden="true">{initialOf(displayName(user))}</span>
                  <div>
                    <h1 className="account-head-title">Account</h1>
                    <p className="account-head-sub">Signed in as {displayName(user)}</p>
                  </div>
                </div>
                <div className="account-card">
                  <div className="account-row">
                    <span className="account-label">Username</span>
                    <span className="account-value">{user.username || user.email}</span>
                  </div>
                  <div className="account-row">
                    <span className="account-label">Email</span>
                    <span className="account-value account-value--muted">{user.email}</span>
                  </div>
                  <div className="account-row">
                    <span className="account-label">Account</span>
                    <span className="account-value account-value--muted">Free &mdash; signed in with Google</span>
                  </div>
                  <div className="account-row">
                    <span className="account-label">Sign Out</span>
                    <button className="btn btn-danger" type="button" onClick={signOut}>
                      Sign Out
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="account-card">
                <div className="account-guest">
                  <span className="account-guest-icon">
                    <Star className="od-icon" aria-hidden="true" />
                  </span>
                  <h2>You&rsquo;re browsing as a guest</h2>
                  <p>
                    Sign in to unlock unlimited symbol views and keep your session in sync across every CoreComp
                    page.
                  </p>
                  <div className="account-guest-actions">
                    <Button to="/login" size="lg">Sign In</Button>
                    <Button to="/login?mode=signup" variant="secondary" size="lg">Create Account</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <AppFooter />
    </>
  );
}

export default Account;
