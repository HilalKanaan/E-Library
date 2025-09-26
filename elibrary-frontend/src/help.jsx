// elibrary-frontend/src/help.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function Help() {
  return (
    <div className="card" style={{ maxWidth: 980, margin: "16px auto" }}>
      <h2>Help Center</h2>
      <p className="muted">
        Stuck? Start here. Browse common questions, policies, and quick tips for
        getting the most from eLibrary.
      </p>

      {/* Quick actions */}
      <section
        className="grid"
        style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}
      >
        <QuickCard title="Search tips" to="#search" icon="🔎" />
        <QuickCard title="Borrow & renew" to="#borrow" icon="📚" />
        <QuickCard title="Reviews & ratings" to="#reviews" icon="⭐" />
        <QuickCard title="Favorites & follows" to="#favorites" icon="❤️" />
        <QuickCard title="Notifications" to="#notifications" icon="🔔" />
        <QuickCard title="Recommendations" to="#recs" icon="🧠" />
        <QuickCard title="Account & privacy" to="#account" icon="👤" />
        <QuickCard title="Contact support" to="#contact" icon="✉️" />
      </section>

      {/* Search */}
      <Section id="search" title="Finding books (search tips)">
        <ul>
          <li>
            Search by <b>title</b>, <b>author</b>, <b>ISBN</b>, or <b>genre</b>.
          </li>
          <li>
            Partial words work: try <code>sap</code> to find <i>Sapiens</i>.
          </li>
          <li>
            Use the Home tabs or rows for <b>Popular</b>, <b>New releases</b>,
            and
            <b> From authors you follow</b>.
          </li>
        </ul>
      </Section>

      {/* Borrowing */}
      <Section id="borrow" title="Borrowing, returning & renewing">
        <dl>
          <dt>How do I borrow a book?</dt>
          <dd>
            Open a book’s page and click <b>Borrow</b>. If it’s available, it’s
            added to <Link to="/my-borrows">My Borrows</Link>.
          </dd>

          <dt>Loan length</dt>
          <dd>
            Standard loan: <b>14 days</b>. The due date appears on your borrow.
          </dd>

          <dt>Renewals</dt>
          <dd>
            You can renew an active (non-overdue) loan up to <b>2</b> times. On
            your borrow, click <b>Renew</b>. Each renewal extends by 14 days.
          </dd>

          <dt>Returns</dt>
          <dd>
            Click <b>Return</b> on the borrow when you’re done. If you’re late,
            the status shows <b>Overdue</b>.
          </dd>
        </dl>
      </Section>

      {/* Reviews */}
      <Section id="reviews" title="Reviews & ratings">
        <ul>
          <li>Rate books from 1–5 stars and optionally add a short comment.</li>
          <li>
            Each user can leave <b>one</b> review per book (you can update it
            anytime).
          </li>
          <li>Average ratings show as stars on thumbnails and book pages.</li>
        </ul>
      </Section>

      {/* Favorites & follows */}
      <Section id="favorites" title="Favorites & author follows">
        <ul>
          <li>
            Click the heart on any book to add/remove it from your{" "}
            <b>Favorites</b>.
          </li>
          <li>
            Follow an author from the author page or the Trending Authors rail
            to get notified when they publish new books.
          </li>
        </ul>
      </Section>

      {/* Notifications */}
      <Section id="notifications" title="Notifications">
        <ul>
          <li>
            Click the bell in the top-right to open notifications. Use{" "}
            <b>Mark all read</b> to clear them.
          </li>
          <li>
            Examples: new books from followed authors, important system
            messages.
          </li>
        </ul>
      </Section>

      {/* Recommendations */}
      <Section id="recs" title="Personalized recommendations">
        <ul>
          <li>
            The <b>Recommended for you</b> row adapts based on what you borrow,
            favorite, review, and browse.
          </li>
          <li>
            Add more ratings to improve suggestions. You can also tune the Home
            layout in <Link to="/settings">Settings</Link>.
          </li>
        </ul>
      </Section>

      {/* Account & privacy */}
      <Section id="account" title="Account, settings & privacy">
        <ul>
          <li>
            Visit <Link to="/settings">Settings</Link> to switch themes
            (light/dark), compact mode, and choose which rows appear on Home.
          </li>
          <li>
            Update your display name and avatar on <Link to="/me">Profile</Link>
            .
          </li>
          <li>
            We store only what’s needed to run the library (borrows, reviews,
            favorites, follows). You can delete your reviews/favorites anytime.
          </li>
        </ul>
      </Section>

      {/* Troubleshooting */}
      <Section title="Troubleshooting">
        <details>
          <summary>“Borrow” is disabled</summary>
          <p>
            You may have reached your active borrow limit or there are no copies
            available. Return a book or try again later.
          </p>
        </details>
        <details>
          <summary>I can’t see ratings on thumbnails</summary>
          <p>
            Make sure you’re on the latest build and that books have reviews.
            Try refreshing the page (Ctrl/Cmd + R).
          </p>
        </details>
        <details>
          <summary>Something looks off in dark mode</summary>
          <p>
            Toggle light/dark in <Link to="/settings">Settings</Link>. If styles
            still glitch, hard refresh the browser cache.
          </p>
        </details>
      </Section>

      {/* Contact */}
      <Section id="contact" title="Contact & feedback">
        <p>
          Can’t find an answer? Send feedback from the notification menu or
          email
          <a href="mailto:support@elibrary.local" className="ml-2">
            support@elibrary.local
          </a>
          .
        </p>
        <p className="muted">
          Response times: Mon–Fri, 9am–5pm. We value bug reports and feature
          requests!
        </p>
      </Section>
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="card">
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

function QuickCard({ title, to, icon }) {
  return (
    <Link to={to} className="card" style={{ textDecoration: "none" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          aria-hidden
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            display: "grid",
            placeItems: "center",
            background: "var(--brand-weak)",
            color: "var(--brand-ink)",
            fontSize: 20,
            flex: "0 0 auto",
          }}
        >
          {icon}
        </div>
        <div style={{ fontWeight: 700, color: "inherit" }}>{title}</div>
      </div>
    </Link>
  );
}
