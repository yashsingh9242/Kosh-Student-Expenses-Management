import React, { useState } from "react";
import { BrandLogo, NavIcon } from "./Icons";

export default function LandingPage({ onOpenAuth }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollToSection = (id) => {
    setMenuOpen(false);
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="landing">
      <header className="landing-nav">
        <button className="landing-brand" type="button" onClick={() => scrollToSection("top")} aria-label="Kosh home">
          <BrandLogo />
          <span>kosh</span>
        </button>

        <button
          className="icon-button landing-menu-button"
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Open site navigation"
          aria-expanded={menuOpen}
          aria-controls="landingNavigation"
        >
          <NavIcon name="menu" />
        </button>

        <nav id="landingNavigation" className={menuOpen ? "open" : ""} aria-label="Landing navigation">
          <button type="button" onClick={() => scrollToSection("top")}>
            Home
          </button>
          <button type="button" onClick={() => scrollToSection("public-features")}>
            Features
          </button>
          <button type="button" onClick={() => scrollToSection("public-about")}>
            About
          </button>
          <button type="button" onClick={() => scrollToSection("public-contact")}>
            Contact
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAuth("login");
            }}
          >
            Login
          </button>
        </nav>

        <div className="landing-nav-actions">
          <button className="button secondary" type="button" onClick={() => onOpenAuth("login")}>
            Log in
          </button>
          <button className="button" type="button" onClick={() => onOpenAuth("signup")}>
            Get started
          </button>
        </div>
      </header>

      <div className="landing-hero">
        <div className="landing-copy">
          <span className="landing-kicker">Student money, made clear</span>
          <h2>
            Manage Your Money,
            <br />
            <span>Smarter.</span>
          </h2>
          <p>
            Meet your new financial companion. Track expenses, manage budgets, split bills and build smarter saving
            habits — all in one place.
          </p>
          <div className="landing-actions">
            <button className="button" type="button" onClick={() => onOpenAuth("signup")}>
              Get Started Free
            </button>
            <button className="button secondary" type="button" onClick={() => scrollToSection("public-features")}>
              Explore Features
            </button>
          </div>
          <div className="trust-row">
            <span>
              <span className="inline-icon">
                <NavIcon name="check" />
              </span>
              Private by default
            </span>
            <span>
              <span className="inline-icon">
                <NavIcon name="check" />
              </span>
              MongoDB secured
            </span>
            <span>
              <span className="inline-icon">
                <NavIcon name="check" />
              </span>
              Hindi &amp; English
            </span>
          </div>
        </div>

        <div className="landing-preview" aria-label="Illustrative Kosh dashboard preview">
          <span className="badge warning" style={{ marginBottom: 12 }}>
            DEMO DATA — not live account information
          </span>
          <div className="preview-top">
            <span>
              <b>₹10,450</b>
              <small>Available balance</small>
            </span>
            <span className="preview-month">November</span>
          </div>
          <div className="preview-grid">
            <div>
              <small>Income</small>
              <b>₹18,000</b>
            </div>
            <div>
              <small>Expenses</small>
              <b>₹5,550</b>
            </div>
            <div>
              <small>Saved</small>
              <b>₹2,000</b>
            </div>
          </div>
          <div className="preview-chart">
            <div style={{ height: "38%" }} />
            <div style={{ height: "56%" }} />
            <div style={{ height: "44%" }} />
            <div style={{ height: "72%" }} />
            <div style={{ height: "62%" }} />
            <div style={{ height: "84%" }} />
            <div style={{ height: "68%" }} />
          </div>
        </div>
      </div>

      <section id="public-features" className="landing-section">
        <p className="eyebrow">Everything in one place</p>
        <h2>Built around a student’s real money life</h2>
        <div className="feature-grid">
          <article>
            <span>
              <NavIcon name="transactions" />
            </span>
            <h3>Daily transactions</h3>
            <p>Add, search and edit expenses or income in seconds.</p>
          </article>
          <article>
            <span>
              <NavIcon name="budgets" />
            </span>
            <h3>Smart budgets</h3>
            <p>Set monthly and category limits with clear progress.</p>
          </article>
          <article>
            <span>
              <NavIcon name="goals" />
            </span>
            <h3>Savings goals</h3>
            <p>Track targets and contributions without guesswork.</p>
          </article>
          <article>
            <span>
              <NavIcon name="groups" />
            </span>
            <h3>Shared expenses</h3>
            <p>Split room and friend costs and see who owes whom.</p>
          </article>
        </div>
      </section>

      <section id="public-how" className="landing-section landing-how">
        <div>
          <p className="eyebrow">How it works</p>
          <h2>From first entry to monthly clarity</h2>
        </div>
        <div className="how-grid">
          <article>
            <b>1</b>
            <div>
              <h3>Create an account</h3>
              <p>Sign up with an email and secure password.</p>
            </div>
          </article>
          <article>
            <b>2</b>
            <div>
              <h3>Add your money</h3>
              <p>Record allowance, income and everyday expenses.</p>
            </div>
          </article>
          <article>
            <b>3</b>
            <div>
              <h3>Make better choices</h3>
              <p>Follow budgets, savings and clear spending reports.</p>
            </div>
          </article>
        </div>
      </section>

      <section id="public-about" className="landing-section landing-about">
        <img
          src="/assets/students-finance.jpg"
          alt="Students collaborating while planning their studies and finances"
          loading="lazy"
        />
        <div>
          <p className="eyebrow">About Kosh</p>
          <h2>Built for the way students actually manage money.</h2>
          <p>
            Kosh keeps allowance, expenses, shared costs and savings together, with simple language and practical
            reminders.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <p className="eyebrow">Student-friendly by design</p>
        <h2>Why Kosh?</h2>
        <div className="feature-grid">
          <article>
            <h3>Simple to start</h3>
            <p>No spreadsheet setup or complicated finance vocabulary.</p>
          </article>
          <article>
            <h3>Private by default</h3>
            <p>Personal financial records are isolated per authenticated account.</p>
          </article>
          <article>
            <h3>Real insights</h3>
            <p>Recommendations are calculated from connected data, never fabricated.</p>
          </article>
          <article>
            <h3>Built for mobile</h3>
            <p>Capture, track and review money on the go.</p>
          </article>
        </div>
      </section>

      <section id="public-faq" className="landing-section">
        <p className="eyebrow">Frequently asked questions</p>
        <div className="landing-faq">
          <details>
            <summary>Is the public dashboard real student data?</summary>
            <p>No. It is clearly labelled demo data and is separate from any signed-in account.</p>
          </details>
          <details>
            <summary>Can I use Kosh without a college account?</summary>
            <p>Yes. The public site is visible to everyone; personal features require sign-up.</p>
          </details>
          <details>
            <summary>How is my financial data protected?</summary>
            <p>Passwords are salted and hashed, and JWT authentication isolates each user’s MongoDB records.</p>
          </details>
          <details>
            <summary>Is the financial health score a credit score?</summary>
            <p>No. It is a transparent budgeting and saving habit indicator, not an official financial rating.</p>
          </details>
        </div>
      </section>

      <section id="public-contact" className="landing-section landing-contact">
        <div>
          <p className="eyebrow">Contact</p>
          <h2>Questions or feedback?</h2>
          <p>Use the in-app help form after signing in. It saves your request directly to the Kosh backend.</p>
        </div>
        <button className="button" type="button" onClick={() => onOpenAuth("signup")}>
          Create account
        </button>
      </section>

      <section className="landing-section landing-cta">
        <div>
          <p className="eyebrow">Start today</p>
          <h2>Your money. Your goals. Your future.</h2>
        </div>
        <button className="button" type="button" onClick={() => onOpenAuth("signup")}>
          Get started free
        </button>
      </section>

      <footer className="landing-footer">
        <div>
          <strong>kosh</strong>
          <p className="small muted">A student-first financial companion.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <a href="#public-about">About</a>
          <a href="#public-faq">Privacy &amp; security</a>
          <a href="#public-contact">Help &amp; support</a>
        </nav>
      </footer>
    </section>
  );
}
