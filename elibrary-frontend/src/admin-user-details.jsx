import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { adminGetUser } from "./api";

const Card = ({ children, style }) => (
  <div className="card" style={{ padding: 16, ...style }}>
    {children}
  </div>
);
const Grid = ({ cols = 3, children }) => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`,
      gap: 12,
    }}
  >
    {children}
  </div>
);

export default function AdminUserDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await adminGetUser(id);
        if (!ignore) setData(res || {});
      } catch (e) {
        if (!ignore) setErr(e?.message || "failed to load user");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) return <Card>Loading…</Card>;
  if (err) return <Card>{err}</Card>;

  // Safely unwrap with fallbacks
  const user = data?.user ?? {};
  const activeBorrows = data?.activeBorrows ?? [];
  const borrowHistory = data?.borrowHistory ?? [];
  const reviews = data?.reviews ?? [];
  const favorites = data?.favorites ?? [];
  const stats = data?.stats ?? {
    activeCount: activeBorrows.length,
    totalBorrows: borrowHistory.length + activeBorrows.length,
    reviewsCount: reviews.length,
    favoritesCount: favorites.length,
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div
            className="avatar"
            style={{
              width: 48,
              height: 48,
              backgroundImage: user.avatarUrl
                ? `url(${user.avatarUrl})`
                : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div>
            <h2 style={{ margin: 0 }}>{user.displayName || user.username}</h2>
            <div className="muted">
              {user.username} • {user.role}
            </div>
          </div>
        </div>
      </Card>

      <Grid cols={4}>
        <Stat title="Active" value={stats.activeCount ?? 0} />
        <Stat title="Total Borrows" value={stats.totalBorrows ?? 0} />
        <Stat title="Reviews" value={stats.reviewsCount ?? 0} />
        <Stat title="Favorites" value={stats.favoritesCount ?? 0} />
      </Grid>

      <Card>
        <h3 style={{ marginTop: 0 }}>Active Borrows</h3>
        <Table
          empty="No active borrows."
          columns={["Book", "Borrowed", "Due", "Renewals"]}
          rows={activeBorrows.map((b) => [
            <Link to={`/books/${b.bookId}`}>
              {b.bookTitle} <small className="muted">by {b.bookAuthor}</small>
            </Link>,
            fmt(b.borrowedAt),
            fmt(b.dueDate),
            b.renewalsCount ?? 0,
          ])}
        />
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Borrow History</h3>
        <Table
          empty="No history."
          columns={["Book", "Borrowed", "Returned", "Renewals"]}
          rows={borrowHistory.map((b) => [
            <Link to={`/books/${b.bookId}`}>
              {b.bookTitle} <small className="muted">by {b.bookAuthor}</small>
            </Link>,
            fmt(b.borrowedAt),
            fmt(b.returnedAt),
            b.renewalsCount ?? 0,
          ])}
        />
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Recent Reviews</h3>
        <Table
          empty="No reviews."
          columns={["Book", "Rating", "Comment", "At"]}
          rows={reviews.map((r) => [
            <Link to={`/books/${r.bookId}`}>{r.bookTitle}</Link>,
            `${r.rating ?? 0} ★`,
            r.comment || "—",
            fmt(r.createdAt),
          ])}
        />
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Favorites</h3>
        {favorites.length === 0 ? (
          <small className="muted">No favorites.</small>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
              gap: 12,
            }}
          >
            {favorites.map((f) => (
              <Link
                key={f.bookId}
                to={`/books/${f.bookId}`}
                className="card"
                style={{
                  padding: 12,
                  textDecoration: "none",
                  color: "inherit",
                }}
              >
                <div
                  className="cover"
                  style={{
                    height: 160,
                    borderRadius: 10,
                    backgroundImage: f.coverUrl
                      ? `url(${f.coverUrl})`
                      : undefined,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    marginBottom: 8,
                  }}
                />
                <div style={{ fontWeight: 600 }}>{f.title}</div>
                <div className="muted">{f.author}</div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ title, value }) {
  return (
    <div className="card" style={{ padding: 12 }}>
      <div className="muted" style={{ fontSize: 12 }}>
        {title}
      </div>
      <div style={{ fontWeight: 700, fontSize: 22 }}>{value}</div>
    </div>
  );
}

function Table({ columns, rows, empty }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <small className="muted">{empty}</small>
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function fmt(v) {
  if (!v) return "—";
  try {
    return new Date(v).toLocaleString();
  } catch {
    return String(v);
  }
}
