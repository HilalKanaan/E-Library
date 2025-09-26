import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyProfile, listFavorites } from "./api";

export default function Profile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // favorites state
  const [favItems, setFavItems] = useState([]);
  const [favTotal, setFavTotal] = useState(0);
  const [favPage, setFavPage] = useState(1);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await getMyProfile();
        if (!ignore) setData(res);
      } catch (e) {
        if (!ignore) setErr(e?.message || "Failed to load profile");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  // load favorites whenever page increments
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const d = await listFavorites(favPage, 24);
        if (!ignore) {
          setFavItems((prev) => [...prev, ...d.items]);
          setFavTotal(d.total || 0);
        }
      } catch {
        // ignore favorites errors so profile still loads
      }
    })();
    return () => {
      ignore = true;
    };
  }, [favPage]);

  if (loading)
    return (
      <div className="container">
        <div className="card">
          <p>Loading…</p>
        </div>
      </div>
    );
  if (err)
    return (
      <div className="container">
        <div className="card">
          <p>{err}</p>
        </div>
      </div>
    );
  if (!data) return null;

  const u = data.user || {};
  const s = data.stats || {};
  const badges = data.badges || [];

  const initial = (u.displayName || u.username || "?")
    .slice(0, 1)
    .toUpperCase();

  return (
    <div className="container">
      {/* HERO */}
      <div
        className="card"
        style={{ display: "flex", alignItems: "center", gap: 16 }}
      >
        <div
          className="avatar xl"
          style={{
            backgroundImage: u.avatarUrl ? `url(${u.avatarUrl})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          aria-hidden
        >
          {!u.avatarUrl && initial}
        </div>
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0 }}>{u.displayName || u.username}</h1>
          {u.bio && (
            <div className="muted" style={{ marginTop: 6 }}>
              {u.bio}
            </div>
          )}
        </div>
        <Link to="/my-borrows" className="button secondary">
          My Library
        </Link>
      </div>

      {/* STATS STRIP */}
      <div className="stats-grid">
        <StatCard label="Books read" value={s.booksRead} icon="📚" />
        <StatCard
          label="Hours read"
          value={s.hoursRead?.toFixed?.(1) ?? 0}
          icon="⏱️"
        />
        <StatCard
          label="Avg rating"
          value={s.avgRating?.toFixed?.(1) ?? 0}
          icon="⭐"
        />
        <StatCard
          label="Top genres"
          value={(s.topGenres || []).slice(0, 3).join(", ") || "—"}
          icon="🏷️"
        />
      </div>

      {/* BADGES */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Badges</h3>
        <div className="badges">
          {badges.map((b) => (
            <Badge key={b.id} badge={b} />
          ))}
          {badges.length === 0 && (
            <small className="muted">No badges yet.</small>
          )}
        </div>
      </div>

      {/* FAVORITES */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Favorites</h3>
        {favItems.length === 0 ? (
          <small className="muted">You haven’t added any favorites yet.</small>
        ) : (
          <>
            <div
              className="grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))",
                gap: 12,
              }}
            >
              {favItems.map((b) => (
                <Link
                  key={b.bookId}
                  to={`/books/${b.bookId}`}
                  className="card"
                  style={{ padding: 10 }}
                >
                  <div
                    className="cover"
                    style={{
                      height: 220,
                      borderRadius: 12,
                      backgroundImage: `url(${b.coverUrl || ""})`,
                    }}
                  />
                  <div style={{ marginTop: 8, fontWeight: 600 }}>{b.title}</div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {b.authorName}
                  </div>
                </Link>
              ))}
            </div>
            {favItems.length < favTotal && (
              <div style={{ marginTop: 12 }}>
                <button
                  className="button secondary"
                  onClick={() => setFavPage((p) => p + 1)}
                >
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div className="card stat">
      <div className="stat-icon">{icon}</div>
      <div className="stat-main">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function Badge({ badge }) {
  const achieved = !!badge.achieved;
  return (
    <div className={`badge-tile ${achieved ? "on" : "off"}`}>
      <div className="bt-title">{badge.title}</div>
      <div className="bt-desc">{badge.description}</div>
      {!achieved && <div className="bt-lock">Locked</div>}
    </div>
  );
}
