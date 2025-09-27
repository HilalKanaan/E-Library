import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  listBooks,
  favoriteIds,
  listAuthors,
  followAuthor,
  unfollowAuthor,
  listFollows,
  recommendedForMe,
} from "./api";
import FavoriteButton from "./FavoriteButton";
import { loadSettings } from "./settings-store";

/* ---------- helpers ---------- */
const getAvg = (b) => b?.averageRating ?? b?.avgRating ?? b?.rating ?? 0;
const asRating1 = (v) => (Number.isFinite(+v) ? (+v).toFixed(1) : "0.0");

/* ---------- tiny 5-star display (supports halves) ---------- */
function StarRating({ value = 0 }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const full = Math.floor(v);
  const half = v - full >= 0.25 && v - full < 0.75 ? 1 : 0;
  const extraFull = v - full >= 0.75 ? 1 : 0; // round up visually
  const stars = new Array(5).fill(0).map((_, i) => {
    const idx = i + 1;
    let type = "empty";
    if (idx <= full + extraFull) type = "full";
    else if (idx === full + 1 && half) type = "half";
    return type;
  });

  return (
    <span
      aria-label={`Rating ${asRating1(v)} out of 5`}
      style={{ display: "inline-flex", gap: 2 }}
    >
      {stars.map((t, i) => (
        <svg key={i} width="14" height="14" viewBox="0 0 24 24" aria-hidden>
          {t === "full" && (
            <path
              fill="currentColor"
              d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.62L12 2 9.19 8.62 2 9.24l5.46 4.73L5.82 21z"
            />
          )}
          {t === "half" && (
            <>
              <path
                fill="currentColor"
                d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.62L12 2"
              />
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                d="M12 2 9.19 8.62 2 9.24l5.46 4.73L5.82 21 12 17.27"
              />
            </>
          )}
          {t === "empty" && (
            <path
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              d="M12 2 9.19 8.62 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.62z"
            />
          )}
        </svg>
      ))}
    </span>
  );
}

/* ---------- horizontal row with chevrons ---------- */
function Row({ title, books, favSet }) {
  const scroller = useRef(null);
  const scrollByViewport = (dir) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.round(el.clientWidth * 0.9),
      behavior: "smooth",
    });
  };

  if (!books || books.length === 0) return null;

  return (
    <section className="row-sec">
      <div className="row-head">
        <h3 style={{ margin: 0, flex: 1 }}>{title}</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="button secondary"
            onClick={() => scrollByViewport(-1)}
            aria-label="Scroll left"
          >
            ‹
          </button>
          <button
            className="button secondary"
            onClick={() => scrollByViewport(1)}
            aria-label="Scroll right"
          >
            ›
          </button>
        </div>
      </div>

      <div ref={scroller} className="row-scroller">
        {books.map((b) => (
          <div key={b.id}>
            <BookCard book={b} isFav={favSet.has(b.id)} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ======================================================================= */

export default function Home() {
  const [q, setQ] = useState("");
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  // settings (read-only snapshot at mount)
  const settings = useMemo(() => loadSettings(), []);

  // recommendations
  const [recs, setRecs] = useState([]);

  // authors + follows (right rail)
  const [trendingAuthors, setTrendingAuthors] = useState([]);
  const [following, setFollowing] = useState([]);

  // user's favorite book ids
  const [favSet, setFavSet] = useState(new Set());

  // Load personalized recommendations (if logged in + enabled)
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        if (settings.recs?.enabled && localStorage.getItem("token")) {
          const res = await recommendedForMe(24);
          if (!ignore) setRecs(res.items || []);
        }
      } catch {}
    })();
    return () => {
      ignore = true;
    };
  }, [settings.recs?.enabled]);

  // Load books
  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        const res = await listBooks({ page: 1, pageSize: 200, q });
        if (!ignore) setBooks(res.items ?? []);
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [q]);

  // Load favorites
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const ids = await favoriteIds();
        if (!ignore) setFavSet(new Set(ids));
      } catch {}
    })();
    return () => {
      ignore = true;
    };
  }, []);

  // Load authors + follows (right rail)
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [authors, follows] = await Promise.all([
          listAuthors(""),
          listFollows(),
        ]);
        if (!ignore) {
          setTrendingAuthors(authors || []);
          setFollowing(
            (follows || []).map((n) => (n || "").trim().toLowerCase())
          );
        }
      } catch {}
    })();
    return () => {
      ignore = true;
    };
  }, []);

  /* ---------- row slices ---------- */
  const popular = useMemo(
    () => [...books].sort((a, b) => getAvg(b) - getAvg(a)).slice(0, 18),
    [books]
  );
  const newReleases = useMemo(
    () =>
      [...books]
        .sort((a, b) => (b.publishedYear ?? 0) - (a.publishedYear ?? 0))
        .slice(0, 18),
    [books]
  );
  const fromFollowedAuthors = useMemo(() => {
    if (following.length === 0) return [];
    const set = new Set(following);
    return books
      .filter((b) => set.has((b.author || "").trim().toLowerCase()))
      .slice(0, 18);
  }, [books, following]);

  return (
    <div className="layout">
      <aside className="side">
        <div className="brand">📚 eLibrary</div>
        <nav
          className="nav"
          style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `chip ${isActive ? "chip-active" : ""}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/discover"
            className={({ isActive }) =>
              `chip ${isActive ? "chip-active" : ""}`
            }
          >
            Discover
          </NavLink>

          <Link to="/settings" className="chip">
            Settings
          </Link>
          <Link className="chip" to="/help">
            Help
          </Link>
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <input
            placeholder="Search books, authors…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="avatar" />
        </header>

        {loading ? (
          <p className="muted">Loading…</p>
        ) : (
          <>
            {settings.rows?.recs && recs.length > 0 && (
              <Row title="Recommended for you" books={recs} favSet={favSet} />
            )}
            {settings.rows?.popular && (
              <Row title="Popular" books={popular} favSet={favSet} />
            )}
            {settings.rows?.new && (
              <Row title="New releases" books={newReleases} favSet={favSet} />
            )}
            {settings.rows?.following && fromFollowedAuthors.length > 0 && (
              <Row
                title="From authors you follow"
                books={fromFollowedAuthors}
                favSet={favSet}
              />
            )}
          </>
        )}
      </main>

      <aside className="rail">
        <section className="panel">
          <h3>Trending Authors</h3>
          <TrendingAuthors
            authors={[...(trendingAuthors || [])]
              .sort((a, b) => (b.booksCount ?? 0) - (a.booksCount ?? 0))
              .slice(0, 5)}
            following={following}
            onToggle={async (a) => {
              try {
                const isFollowing = following.includes(
                  (a.name || "").trim().toLowerCase()
                );
                if (isFollowing) {
                  await unfollowAuthor(a.id || a.name);
                  setFollowing((list) =>
                    list.filter((n) => n !== a.name.trim().toLowerCase())
                  );
                } else {
                  await followAuthor(a.id || a.name);
                  setFollowing((list) => [
                    ...list,
                    a.name.trim().toLowerCase(),
                  ]);
                }
              } catch (e) {
                alert(e?.message || "Failed to update follow.");
              }
            }}
          />
        </section>
      </aside>
    </div>
  );
}

/* ---------- Card ---------- */
function BookCard({ book, isFav }) {
  const detailsTo = `/books/${book.id}`;
  const authorTo = `/author/${encodeURIComponent(book.author || "Unknown")}`;
  const avg = getAvg(book);

  return (
    <div className="card book">
      <FavoriteButton bookId={book.id} initial={!!isFav} size="icon" />
      <Link
        to={detailsTo}
        className="cover"
        style={{
          backgroundImage: `url(${book.coverUrl || ""})`,
          display: "block",
        }}
        aria-label={`Open ${book.title}`}
      />
      <div className="meta">
        <Link
          to={detailsTo}
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div className="title" title={book.title}>
            {book.title}
          </div>
        </Link>

        <div className="author">
          <Link to={authorTo} style={{ textDecoration: "none" }}>
            {book.author || "Unknown"}
          </Link>
        </div>

        <div
          className="sub"
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <StarRating value={avg} />
          <span>{asRating1(avg)}</span>
          <span>· {book.publishedYear ?? "—"}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Right rail authors ---------- */
function TrendingAuthors({ authors, following, onToggle }) {
  const isFollowing = (name) =>
    following.includes((name || "").trim().toLowerCase());

  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {authors.map((a) => {
        const initial = (a.name || "?").slice(0, 1).toUpperCase();
        return (
          <li
            key={a.id || a.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 0",
            }}
          >
            <div
              className="avatar"
              style={{
                width: 28,
                height: 28,
                backgroundImage: a.photoUrl ? `url(${a.photoUrl})` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
                fontSize: 12,
                fontWeight: 700,
                color: "#58627a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              aria-hidden
            >
              {!a.photoUrl && initial}
            </div>

            <div style={{ flex: 1 }}>
              <Link
                to={`/author/${encodeURIComponent(a.name)}`}
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <div style={{ fontWeight: 600 }}>{a.name}</div>
              </Link>
              <div className="muted">
                {a.booksCount ?? 0}{" "}
                {(a.booksCount ?? 0) === 1 ? "book" : "books"}
              </div>
            </div>

            <button
              className="button secondary"
              style={{ padding: "6px 10px" }}
              onClick={() => onToggle(a)}
            >
              {isFollowing(a.name) ? "Following" : "Follow"}
            </button>
          </li>
        );
      })}
      {authors.length === 0 && (
        <li>
          <small className="muted">No authors yet.</small>
        </li>
      )}
    </ul>
  );
}
