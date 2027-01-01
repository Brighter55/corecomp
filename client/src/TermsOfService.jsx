import PublicHeader from "./design/PublicHeader.jsx";
import AppFooter from "./design/AppFooter.jsx";
import "./legal.css";

function TermsOfService() {
  return (
    <>
      <PublicHeader />
      <main id="main" className="app-main">
        <article className="legal">
          <h1 className="legal-title">Terms of Service</h1>
          <p className="legal-updated">Last updated: 3/2/26</p>

          <section className="legal-section">
            <h2>By using this application, you agree to the following</h2>
            <ul className="legal-list">
              <li>You will use the service lawfully</li>
              <li>The service is provided &quot;as is&quot; with no warranties</li>
              <li>We may suspend or terminate accounts for misuse</li>
              <li>We are not liable for damages resulting from use of the service</li>
            </ul>
            <p style={{ marginTop: 14 }}>These terms may be updated at any time</p>
          </section>
        </article>
      </main>
      <AppFooter />
    </>
  );
}

export default TermsOfService;
