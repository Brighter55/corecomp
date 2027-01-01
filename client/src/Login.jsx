import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "./auth/AuthProvider.jsx";
import { authenticatedClient } from "./helpers/api.js";
import Brand from "./design/Brand.jsx";
import PublicHeader from "./design/PublicHeader.jsx";
import AppFooter from "./design/AppFooter.jsx";
import { useSignOut } from "./design/useSignOut.js";
import { displayName, initialOf } from "./design/utils.js";
import "./login.css";

function Login() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const signOut = useSignOut();
  const message = location.state && location.state.message;
  const signup = new URLSearchParams(location.search).get("mode") === "signup";
  const [error, setError] = useState(null);

  async function handleGoogleSuccess(credentialResponse) {
    setError(null);
    try {
      const response = await authenticatedClient({
        endpoint: "/accounts/google-authentication",
        payload: { JWTToken: credentialResponse.credential },
      });
      const data = await response.json();
      if (!response.ok) {
        setError("Google sign-in failed. Try again.");
        return;
      }
      setUser(data);
      navigate("/overview");
    } catch {
      setError("Google sign-in failed. Try again.");
    }
  }

  function handleGoogleError() {
    setError("Google sign-in failed. Try again.");
  }

  const name = displayName(user);

  return (
    <>
      <PublicHeader />
      <main id="main" className="app-main">
        <section className="auth-page">
          <div className="auth-card">
            <Brand />
            {user ? (
              <>
                <h1 className="auth-title">You&rsquo;re signed in</h1>
                <p className="auth-sub">Unlimited symbol views are active on this device.</p>
                <div className="auth-signed">
                  <span className="avatar" aria-hidden="true">{initialOf(name)}</span>
                  <span className="auth-signed-name">{name || "Account"}</span>
                  <span className="auth-signed-email">{user.email}</span>
                </div>
                <div className="stack-12" style={{ marginTop: 24 }}>
                  <Link className="btn btn-primary btn-lg btn-block" to="/overview">
                    Continue to CoreComp
                  </Link>
                  <Link className="btn btn-secondary btn-lg btn-block" to="/account">
                    View account
                  </Link>
                  <button className="btn btn-danger btn-lg btn-block" type="button" onClick={signOut}>
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="auth-title">
                  {signup ? "Create your CoreComp account" : "Sign in to CoreComp"}
                </h1>
                <p className="auth-sub">
                  {signup
                    ? "Unlimited symbol views, a shareable portfolio, and every chart \u2014 free."
                    : "Get unlimited access to every core detail of a company"}
                </p>
                {message || error ? (
                  <p className="notice-bar notice-bar--info auth-message" role="alert">
                    {message || error}
                  </p>
                ) : null}
                <div className="auth-google">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    useOneTap
                    text={signup ? "signup_with" : "continue_with"}
                    shape="pill"
                    size="large"
                  />
                </div>
                <p className="auth-mode-line">
                  {signup ? (
                    <>Already have an account? <Link to="/login">Sign in</Link></>
                  ) : (
                    <>New to CoreComp? <Link to="/login?mode=signup">Create an account</Link></>
                  )}
                </p>
                <div className="auth-foot">
                  <p>Guests get 5 free searches per month. Sign in with Google for unlimited access.</p>
                  <p>
                    By continuing you agree to our <Link to="/tos">Terms of Service</Link> and{" "}
                    <Link to="/privacy-policy">Privacy Policy</Link>.
                  </p>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
      <AppFooter />
    </>
  );
}

export default Login;
