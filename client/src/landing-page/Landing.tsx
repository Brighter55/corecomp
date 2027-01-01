import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import PublicHeader from "../design/PublicHeader.jsx";
import { BrandMark } from "../design/Brand.jsx";
import FAQ from "./components/FAQ.tsx";
import DataSection from "./components/DataSection.tsx";
import LandingFooter from "./components/LandingFooter.tsx";
import { useAuth } from "../auth/AuthProvider.jsx";
import "./landing.css";

function CheckIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  );
}

function Landing() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  return (
    <div className="landing-page" id="top">
      <PublicHeader />
      <main id="main">
        <section id="hero" className="hero" aria-labelledby="hero-title">
          <div className="container hero-inner">
            <p className="hero-kicker">
              <BrandMark markClass="brand-mark hero-kicker-mark" />
              <span>CoreComp</span>
            </p>
            <h1 className="hero-title" id="hero-title">
              An &ldquo;every Core detail of a Company&rdquo; app
            </h1>
            <p className="hero-sub">
              Turns complex financial data into simple, easy-looking graphs with over 20+ years of financial
              data and clear, beginner-friendly explanations.
            </p>
            {loading ? null : (
              <div className="hero-actions">
                {user ? (
                  <button
                    className="btn btn-primary btn-lg"
                    type="button"
                    onClick={() => navigate("/overview")}
                  >
                    Go to Dashboard
                  </button>
                ) : (
                  <>
                    <button
                      className="btn btn-primary btn-lg"
                      type="button"
                      onClick={() => navigate("/overview")}
                    >
                      Try it out!
                      <svg
                        className="od-icon icon-18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </button>
                    <button
                      className="btn btn-secondary btn-lg"
                      type="button"
                      onClick={() => navigate("/login")}
                    >
                      Sign up
                    </button>
                  </>
                )}
              </div>
            )}
            <ul className="hero-proof" aria-label="Why CoreComp">
              <li>
                <CheckIcon className="od-icon icon-16 hero-proof-icon" />
                <span>20+ years of financial data</span>
              </li>
              <li>
                <CheckIcon className="od-icon icon-16 hero-proof-icon" />
                <span>Beginner-friendly explanations</span>
              </li>
              <li>
                <CheckIcon className="od-icon icon-16 hero-proof-icon" />
                <span>Sourced from SEC filings</span>
              </li>
            </ul>
          </div>
        </section>

        <DataSection />

        <section id="pricing" className="pricing" aria-labelledby="pricing-title">
          <div className="container pricing-inner">
            <p className="eyebrow">Pricing</p>
            <h2 className="section-title" id="pricing-title">Free forever</h2>
            <p className="section-lede">CoreComp is completely free. Try any company out today.</p>

            <article className="price-card" aria-label="Free plan">
              <p className="eyebrow price-eyebrow">Free</p>
              <p className="price">
                <span className="price-amount">$0</span>
                <span className="price-period">/ month</span>
              </p>
              <ul className="price-list">
                <li>
                  <Check className="od-icon icon-20 price-check" aria-hidden="true" />
                  <span>5 free searches per month</span>
                </li>
                <li>
                  <Check className="od-icon icon-20 price-check" aria-hidden="true" />
                  <span>Sign in with Google for unlimited access</span>
                </li>
              </ul>
              {!loading ? (
                <>
                  <button
                    className="btn btn-primary btn-lg btn-block"
                    type="button"
                    onClick={() => navigate(user ? "/overview" : "/login")}
                  >
                    {user ? "Go to Dashboard" : "Get started"}
                  </button>
                  {!user ? (
                    <p className="price-foot">
                      Already have an account?{" "}
                      <button className="link-btn" type="button" onClick={() => navigate("/login")}>
                        Sign in
                      </button>
                    </p>
                  ) : null}
                </>
              ) : null}
            </article>
          </div>
        </section>

        <section id="faq" className="faq" aria-labelledby="faq-title">
          <div className="container faq-layout">
            <div className="faq-head">
              <p className="eyebrow">Answers</p>
              <h2 className="section-title" id="faq-title">Frequently Asked Questions</h2>
              <p className="faq-head-note">
                Still curious? Use{" "}
                <a className="link-btn" href="mailto:support@corecomp.cc">Contact us</a> and tell us what
                you are trying to find.
              </p>
            </div>
            <FAQ />
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}

export default Landing;
