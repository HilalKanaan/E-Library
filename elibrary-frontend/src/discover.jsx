import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  discoverTrending,
  discoverNew,
  discoverMostReviewed,
  discoverUnderrated,
  discoverGenres,
  listBooks,
  favoriteIds,
} from "./api";
import FavoriteButton from "./FavoriteButton";

/* ------- helpers ------- */
const getAvg = (b) => b?.averageRating ?? b?.avgRating ?? b?.rating ?? 0;
const asRating1 = (v) => (Number.isFinite(+v) ? (+v).toFixed(1) : "0.0");

/* ------- star visuals ------- */
function StarRating({ value = 0 }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const full = Math.floor(v);
  const half = v - full >= 0.25 && v - full < 0.75 ? 1 : 0;
  const extraFull = v - full >= 0.75 ? 1 : 0;
  const stars = new Array(5).fill(0).map((_, i) => {
    const idx = i + 1;
    if (idx <= full + extraFull) return "full";
    if (idx === full + 1 && half) return "half";
    return "empty";
  });
  return (
    <span
      aria-label={`Rating ${asRating1(v)} / 5`}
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

/* ------- horizontal row ------- */
function Row({ title, books, favSet, onSeeAll }) {
  const scroller = useRef(null);
  const byViewport = (dir) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.round(el.clientWidth * 0.9),
      behavior: "smooth",
    });
  };
  if (!books?.length) return null;

  return (
    <section className="row-sec">
      <div className="row-head" style={{ gap: 8, alignItems: "center" }}>
        <h3 style={{ margin: 0, flex: 1 }}>{title}</h3>
        <div style={{ display: "flex", gap: 8 }}>
          {onSeeAll && (
            <button className="button secondary" onClick={onSeeAll}>
              See all
            </button>
          )}
          <button
            className="button secondary"
            onClick={() => byViewport(-1)}
            aria-label="Left"
          >
            ‹
          </button>
          <button
            className="button secondary"
            onClick={() => byViewport(1)}
            aria-label="Right"
          >
            ›
          </button>
        </div>
      </div>
      <div ref={scroller} className="row-scroller">
        {books.map((b) => (
          <BookCard key={b.id} book={b} isFav={favSet.has(b.id)} />
        ))}
      </div>
    </section>
  );
}

/* ------- card ------- */
function BookCard({ book, isFav }) {
  const detailsTo = `/books/${book.id}`;
  const authorTo = `/author/${encodeURIComponent(book.author || "Unknown")}`;
  const avg = getAvg(book);
  return (
    <div className="card book" style={{ width: "var(--row-card-w)" }}>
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
          style={{ display: "flex", gap: 6, alignItems: "center" }}
        >
          <StarRating value={avg} />
          <span>{asRating1(avg)}</span>
          <span>· {book.publishedYear ?? "—"}</span>
        </div>
      </div>
    </div>
  );
}

/* ------- filter chip ------- */
function Chip({ active, onClick, children }) {
  return (
    <button
      className={"chip" + (active ? " chip-active" : "")}
      onClick={onClick}
      style={{ width: "100%", justifyContent: "flex-start" }}
    >
      {children}
    </button>
  );
}

/* ===================== main page ===================== */
export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [genres, setGenres] = useState([]);
  const [activeGenre, setActiveGenre] = useState(
    searchParams.get("genre") || ""
  );
  const [yearMin, setYearMin] = useState(1990);
  const [yearMax, setYearMax] = useState(new Date().getFullYear());
  const [availableOnly, setAvailableOnly] = useState(false);

  const [favSet, setFavSet] = useState(new Set());
  const [rows, setRows] = useState({
    trending: [],
    newest: [],
    mostReviewed: [],
    underrated: [],
  });
  const [shelf, setShelf] = useState({ title: "", items: [], loading: false });

  // load chips + favorites
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [g, f] = await Promise.all([
          discoverGenres().catch(() => []), // safe if BE not implemented
          favoriteIds().catch(() => []),
        ]);
        if (!ignore) {
          setGenres(g || []);
          setFavSet(new Set(f || []));
        }
      } catch {}
    })();
    return () => {
      ignore = true;
    };
  }, []);

  // helper: compute editorial rows locally (fallback)
  async function computeEditorialFallback() {
    const res = await listBooks({ page: 1, pageSize: 400 });
    const all = res.items || [];
    const byRating = [...all].sort((a, b) => getAvg(b) - getAvg(a));
    const byYear = [...all].sort(
      (a, b) => (b.publishedYear ?? 0) - (a.publishedYear ?? 0)
    );
    const byReviews = [...all].sort(
      (a, b) => (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0)
    );
    const underrated = [...all]
      .filter((b) => getAvg(b) >= 4.2 && (b.reviewsCount ?? 0) <= 20)
      .sort((a, b) => getAvg(b) - getAvg(a));

    return {
      trending: byRating.slice(0, 18),
      newest: byYear.slice(0, 18),
      mostReviewed: byReviews.slice(0, 18),
      underrated: underrated.slice(0, 18),
    };
  }

  // load editorial rows (prefer BE, fallback to client compute)
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [t, n, mr, u] = await Promise.all([
          discoverTrending(18).catch(() => null),
          discoverNew(18).catch(() => null),
          discoverMostReviewed(18).catch(() => null),
          discoverUnderrated(18).catch(() => null),
        ]);

        // if any are missing or empty, compute locally
        if (
          !t?.items?.length ||
          !n?.items?.length ||
          !mr?.items?.length ||
          !u?.items?.length
        ) {
          const local = await computeEditorialFallback();
          if (!ignore) setRows(local);
        } else {
          if (!ignore)
            setRows({
              trending: t.items,
              newest: n.items,
              mostReviewed: mr.items,
              underrated: u.items,
            });
        }
      } catch {
        // complete fallback path
        const local = await computeEditorialFallback();
        if (!ignore) setRows(local);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  // “See all” shelf based on filters (and optional preset)
  const loadShelf = async (title, preset = null) => {
    setShelf((s) => ({ ...s, title, loading: true }));

    // base: list all that match filter panel
    const res = await listBooks({
      page: 1,
      pageSize: 600,
      q: "",
      genre: activeGenre || undefined,
      availableOnly,
    });
    let items = res.items || [];

    // client-side year filter (until BE filter exists)
    items = items.filter(
      (b) =>
        (b.publishedYear ?? yearMin) >= yearMin &&
        (b.publishedYear ?? yearMax) <= yearMax
    );

    // optional preset sorts
    if (preset === "trending") {
      items = items.sort((a, b) => getAvg(b) - getAvg(a));
    } else if (preset === "newest") {
      items = items.sort(
        (a, b) => (b.publishedYear ?? 0) - (a.publishedYear ?? 0)
      );
    } else if (preset === "mostReviewed") {
      items = items.sort(
        (a, b) => (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0)
      );
    } else if (preset === "underrated") {
      items = items
        .filter((b) => getAvg(b) >= 4.2 && (b.reviewsCount ?? 0) <= 20)
        .sort((a, b) => getAvg(b) - getAvg(a));
    }

    setShelf({ title, items, loading: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // keep URL in sync with selected genre
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (activeGenre) next.set("genre", activeGenre);
    else next.delete("genre");
    setSearchParams(next, { replace: true });
  }, [activeGenre]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 20 }}>
      {/* Filters rail */}
      <aside
        className="panel"
        style={{ position: "sticky", top: 76, alignSelf: "start" }}
      >
        <h3 style={{ marginTop: 0 }}>Discover</h3>

        <div style={{ marginTop: 10 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Genres</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
            <Chip active={!activeGenre} onClick={() => setActiveGenre("")}>
              All
            </Chip>
            {genres.map((g) => (
              <Chip
                key={g}
                active={activeGenre === g}
                onClick={() => setActiveGenre(g)}
              >
                {g}
              </Chip>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Year</div>
          <div className="row">
            <input
              type="number"
              value={yearMin}
              onChange={(e) => setYearMin(+e.target.value || 1990)}
              style={{ width: 110 }}
            />
            <span className="muted" aria-hidden>
              to
            </span>
            <input
              type="number"
              value={yearMax}
              onChange={(e) =>
                setYearMax(+e.target.value || new Date().getFullYear())
              }
              style={{ width: 110 }}
            />
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <label className="row" style={{ gap: 10 }}>
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
            />
            <span>Available now</span>
          </label>
        </div>

        <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
          <button
            className="button secondary"
            onClick={() => loadShelf("All results")}
          >
            See all results
          </button>
        </div>
      </aside>

      {/* Content */}
      <main style={{ minWidth: 0 }}>
        {/* Optional “See all” shelf */}
        {shelf.title && (
          <section className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0 }}>{shelf.title}</h3>
              <button
                className="button secondary"
                onClick={() =>
                  setShelf({ title: "", items: [], loading: false })
                }
              >
                Close
              </button>
            </div>
            {shelf.loading ? (
              <p className="muted">Loading…</p>
            ) : (
              <div
                className="grid"
                style={{
                  gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
                }}
              >
                {shelf.items.map((b) => (
                  <BookCard key={b.id} book={b} isFav={favSet.has(b.id)} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Editorial rows */}
        <Row
          title="Trending this week"
          books={rows.trending}
          favSet={favSet}
          onSeeAll={() => loadShelf("Trending this week — all", "trending")}
        />
        <Row
          title="New & noteworthy"
          books={rows.newest}
          favSet={favSet}
          onSeeAll={() => loadShelf("New & noteworthy — all", "newest")}
        />
        <Row
          title="Most reviewed"
          books={rows.mostReviewed}
          favSet={favSet}
          onSeeAll={() => loadShelf("Most reviewed — all", "mostReviewed")}
        />
        <Row
          title="Underrated gems"
          books={rows.underrated}
          favSet={favSet}
          onSeeAll={() => loadShelf("Underrated gems — all", "underrated")}
        />
      </main>
    </div>
  );
}
