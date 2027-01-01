import PublicHeader from "./design/PublicHeader.jsx";
import AppFooter from "./design/AppFooter.jsx";
import "./legal.css";

function PrivacyPolicy() {
  return (
    <>
      <PublicHeader />
      <main id="main" className="app-main">
        <article className="legal">
          <h1 className="legal-title">Privacy Policy</h1>
          <p className="legal-updated">Last updated: 3/2/26</p>
          <p className="legal-intro">
            This application collects basic user information to provide authentication and core features.
          </p>

          <section className="legal-section">
            <h2>Information we collect</h2>
            <p>If you sign in using Google, we may collect: email address</p>
            <p>
              If you sign in using our registration, we may collect: username, email address, and password (hashed)
            </p>
          </section>

          <section className="legal-section">
            <h2>How we use these informations</h2>
            <p>
              These informations are necessary to create and authenticate user accounts, and provide app functionality
            </p>
          </section>

          <section className="legal-section">
            <h2>Google User Data</h2>
            <p>
              Our use of information received from Google APIs adheres to the Google API Services User Data Policy,
              including the Limited Use requirements.
            </p>
          </section>

          <section className="legal-section">
            <h2>Data Sharing</h2>
            <p>We do not sell or share your personal data with third parties.</p>
          </section>

          <section className="legal-section">
            <h2>Data Storage &amp; Security</h2>
            <p>We take reasonable measures to protect user data, but no system is 100% secure.</p>
          </section>

          <section className="legal-section">
            <h2>Contact</h2>
            <p>
              If you have any concerns, contact us at{" "}
              <a href="mailto:support@corecomp.cc">support@corecomp.cc</a>
            </p>
          </section>
        </article>
      </main>
      <AppFooter />
    </>
  );
}

export default PrivacyPolicy;
