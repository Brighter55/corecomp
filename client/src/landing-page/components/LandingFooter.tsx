import { Link } from "react-router-dom";
import { BrandMark } from "../../design/Brand.jsx";
import { useToast } from "../../design/Toast.jsx";

const SOCIAL_PATHS: Record<string, string> = {
  Facebook: "M13.6 21.5v-7.9h2.7l.4-3.1h-3.1V8.5c0-.9.3-1.5 1.6-1.5h1.6V4.2c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.3H7.7v3.1h2.7v7.9h3.2z",
  TikTok: "M16.6 3c.4 2.1 1.8 3.6 3.9 3.9v3c-1.6 0-2.9-.5-3.9-1.3v6.2a5.9 5.9 0 1 1-5-5.8v3.1a2.9 2.9 0 1 0 2 2.7V3h3z",
  YouTube: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z",
};
const SOCIALS = ["Facebook", "TikTok", "YouTube"];

export default function LandingFooter() {
  const { toast } = useToast();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer" aria-labelledby="footer-brand">
      <div className="container footer-main">
        <div className="footer-brand">
          <a className="brand brand-on-dark" href="#top" aria-label="CoreComp — back to top">
            <BrandMark />
            <span className="brand-name" id="footer-brand">CoreComp</span>
          </a>
          <p className="footer-line">
            An &ldquo;every core detail of a company&rdquo; app &mdash; simple graphs, 20+ years of data,
            beginner-friendly explanations.
          </p>
        </div>

        <div className="footer-cols landing-footer-cols">
          <nav className="footer-col" aria-label="Support">
            <h2 className="footer-heading">Support</h2>
            <ul className="footer-list">
              <li><a className="footer-link" href="mailto:support@corecomp.cc">Contact us</a></li>
              <li><a className="footer-link" href="/#faq">FAQ</a></li>
              <li><a className="footer-link" href="/#pricing">Pricing</a></li>
            </ul>
          </nav>
          <nav className="footer-col" aria-label="Product">
            <h2 className="footer-heading">Product</h2>
            <ul className="footer-list">
              <li><Link className="footer-link" to="/overview">Overview</Link></li>
              <li><Link className="footer-link" to="/dip">Dip Finder</Link></li>
              <li><Link className="footer-link" to="/earnings">Earnings Calendar</Link></li>
              <li><Link className="footer-link" to="/portfolio">Portfolio</Link></li>
            </ul>
          </nav>
          <nav className="footer-col" aria-label="Legal">
            <h2 className="footer-heading">Legal</h2>
            <ul className="footer-list">
              <li><Link className="footer-link" to="/privacy-policy">Privacy Policy</Link></li>
              <li><Link className="footer-link" to="/tos">Terms of Service</Link></li>
              <li><Link className="footer-link" to="/upcoming">Upcoming</Link></li>
            </ul>
          </nav>
          <nav className="footer-col" aria-label="Social">
            <h2 className="footer-heading">Social</h2>
            <ul className="social-list">
              {SOCIALS.map((network) => (
                <li key={network}>
                  <button
                    className="social-link"
                    type="button"
                    aria-label={`CoreComp on ${network}`}
                    onClick={() => toast(`CoreComp on ${network} is coming soon.`)}
                  >
                    <svg className="od-icon icon-18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d={SOCIAL_PATHS[network]} />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      <div className="container footer-base">
        <p>&copy; {year} CoreComp. All rights reserved.</p>
        <p>Simple graphs, 20+ years of data.</p>
      </div>
    </footer>
  );
}
