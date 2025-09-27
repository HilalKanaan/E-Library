import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listFavorites } from "./api";
import FavoriteButton from "./FavoriteButton";

function Card({ b }) {
  return (
    <div className="card book" style={{ position: "relative" }}>
      <FavoriteButton bookId={b.id} initial={true} size="icon" />
      <Link
        to={`/books/${b.id}`}
        className="cover"
        style={{
          backgroundImage: `url(${b.coverUrl || ""})`,
          display: "block",
        }}
        aria-label={`Open ${b.title}`}
      />
      <div className="meta">
        <Link
          to={`/books/${b.id}`}
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div className="title" title={b.title}>
            {b.title}
          </div>
        </Link>
        <div className="author">
          <Link
            to={`/author/${encodeURIComponent(b.author || "Unknown")}`}
            style={{ textDecoration: "none" }}
          >
            {b.author || "Unknown"}
          </Link>
        </div>
        <div className="sub muted">
          {b.genre || "—"} · {b.publishedYear ?? "—"}
        </div>
      </div>
    </div>
  );
}

export default function Bookmark() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(24);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("title"); // title | year | author
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const res = await listFavorites(page, pageSize);
        if (!alive) return;
        setItems(res.items || []);
        setTotal(res.total || 0);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [page, pageSize]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let arr = items;
    if (needle) {
      arr = arr.filter(
        (b) =>
          (b.title || "").toLowerCase().includes(needle) ||
          (b.author || "").toLowerCase().includes(needle) ||
          (b.genre || "").toLowerCase().includes(needle)
      );
    }
    const s = sort;
    arr = [...arr].sort((a, b) => {
      if (s === "year") return (b.publishedYear ?? 0) - (a.publishedYear ?? 0);
      if (s === "author") return (a.author || "").localeCompare(b.author || "");
      return (a.title || "").localeCompare(b.title || "");
    });
    return arr;
  }, [items, q, sort]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="layout">
      <aside className="side">
        <div className="brand">📑 Bookmarks</div>
        <nav className="nav" style={{ flexDirection: "column", gap: 6 }}>
          <Link to="/" className="chip">
            ← Back to Home
          </Link>
          <Link to="/discover" className="chip">
            Discover
          </Link>
          <Link to="/settings" className="chip">
            Settings
          </Link>
          <Link to="/help" className="chip">
            Help
          </Link>
        </nav>
      </aside>

      <main className="main">
        <header className="topbar" style={{ gap: 12 }}>
          <input
            placeholder="Search in your bookmarks…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="title">Sort: Title A→Z</option>
            <option value="author">Sort: Author A→Z</option>
            <option value="year">Sort: Newest</option>
          </select>
        </header>

        {loading ? (
          <p className="muted">Loading your bookmarks…</p>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 24 }}>
            <h3>No bookmarks yet</h3>
            <p className="muted">
              Favorite books anywhere in the app and they’ll appear here.
            </p>
            <Link to="/discover" className="button">
              Browse Discover
            </Link>
          </div>
        ) : (
          <>
            <div
              className="grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                gap: 16,
              }}
            >
              {filtered.map((b) => (
                <Card key={b.id} b={b} />
              ))}
            </div>

            <div
              style={{
                display: "flex",
                gap: 8,
                justifyContent: "center",
                alignItems: "center",
                marginTop: 16,
              }}
            >
              <button
                className="button secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                ‹ Prev
              </button>
              <span className="muted">
                Page {page} / {pages}
              </span>
              <button
                className="button secondary"
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={page >= pages}
              >
                Next ›
              </button>
            </div>
          </>
        )}
      </main>

      <aside className="rail">
        <section className="panel">
          <h3>Tips</h3>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Click the heart to remove a bookmark.</li>
            <li>Use the search to filter by title, author, or genre.</li>
            <li>Sort by title, author, or newest first.</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
