import React, { useEffect, useState } from "react";
import { adminOverview } from "./api";

/** Small UI helpers */
const Card = ({ children, style }) => (
  <div className="card" style={{ padding: 16, ...style }}>
    {children}
  </div>
);
const Grid = ({ cols = 4, children }) => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
      gap: 12,
    }}
  >
    {children}
  </div>
);

/** Dashboard */
export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await adminOverview(30);
        if (!ignore) setData(res || {});
      } catch (e) {
        if (!ignore) setErr(e?.message || "admin overview failed");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) return <Card>Loading…</Card>;
  if (err) return <Card>{err}</Card>;

  // New API shape (from AdminController)
  const totals = data?.totals || {};
  const recent = data?.recentBorrows || [];
  const topBooks = data?.topBooks || [];

  // Back-compat (if you later add time series)
  const borrowsByDay = data?.borrowsByDay || [];
  const returnsByDay = data?.returnsByDay || [];
  const newUsersByDay = data?.newUsersByDay || [];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Totals */}
      <Grid cols={5}>
        <Stat title="Users" value={totals.totalUsers ?? 0} />
        <Stat title="Books" value={totals.totalBooks ?? 0} />
        <Stat title="Borrows (total)" value={totals.totalBorrows ?? 0} />
        <Stat title="Active Borrows" value={totals.activeBorrows ?? 0} />
        <Stat title="Reviews" value={totals.reviewsCount ?? 0} />
      </Grid>

      {/* Optional tiny series if your API later returns them */}
      {borrowsByDay.length || returnsByDay.length || newUsersByDay.length ? (
        <Grid cols={3}>
          <SeriesCard title="Borrows (last days)" points={borrowsByDay} />
          <SeriesCard title="Returns (last days)" points={returnsByDay} />
          <SeriesCard title="New users (last days)" points={newUsersByDay} />
        </Grid>
      ) : null}

      {/* Recent activity */}
      <Card>
        <h3 style={{ marginTop: 0 }}>Recent Borrows</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Due</th>
                <th>Returned</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <small className="muted">No recent borrows.</small>
                  </td>
                </tr>
              )}
              {recent.map((b) => (
                <tr key={b.id}>
                  <td>{b.username || b.userId}</td>
                  <td>{b.bookTitle || b.bookId}</td>
                  <td>{fmt(b.borrowedAt)}</td>
                  <td>{fmt(b.dueDate)}</td>
                  <td>{fmt(b.returnedAt) || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Top books */}
      <Card>
        <h3 style={{ marginTop: 0 }}>Top Books (period)</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Times Borrowed</th>
              </tr>
            </thead>
            <tbody>
              {topBooks.length === 0 && (
                <tr>
                  <td colSpan={2}>
                    <small className="muted">No data for this period.</small>
                  </td>
                </tr>
              )}
              {topBooks.map((x) => (
                <tr key={x.bookId}>
                  <td>{x.title}</td>
                  <td>{x.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/** Stat pill */
function Stat({ title, value }) {
  return (
    <div
      className="card"
      style={{
        padding: 12,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        alignItems: "flex-start",
      }}
    >
      <div className="muted" style={{ fontSize: 12 }}>
        {title}
      </div>
      <div style={{ fontWeight: 700, fontSize: 24 }}>{value}</div>
    </div>
  );
}

/** Minimal series card – shows values as a tiny row if provided */
function SeriesCard({ title, points }) {
  const safe = Array.isArray(points) ? points : [];
  return (
    <div className="card" style={{ padding: 12 }}>
      <div className="muted" style={{ fontSize: 12 }}>
        {title}
      </div>
      {safe.length === 0 ? (
        <small className="muted">No data.</small>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${safe.length}, 1fr)`,
            gap: 4,
            marginTop: 8,
          }}
        >
          {safe.map((p, i) => (
            <div
              key={i}
              title={`${p.label ?? p.day ?? ""}: ${p.value ?? p.count ?? 0}`}
              style={{
                background: "rgba(255,255,255,0.6)",
                height: 36,
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12,
              }}
            >
              {p.value ?? p.count ?? 0}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function fmt(v) {
  if (!v) return "";
  try {
    return new Date(v).toLocaleString();
  } catch {
    return String(v);
  }
}
