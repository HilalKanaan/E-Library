import React, { useEffect, useState } from "react";
import { adminListUsers } from "./api";
import { Link } from "react-router-dom";

export default function AdminUsers() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pageSize: 20 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        const res = await adminListUsers(q, page, 20);
        if (!ignore) setData(res);
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [q, page]);

  return (
    <div>
      <div
        className="row"
        style={{ justifyContent: "space-between", marginBottom: 10 }}
      >
        <h2 style={{ margin: 0 }}>Users</h2>
        <input
          placeholder="Search username or display name…"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          style={{ minWidth: 260 }}
        />
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Active</th>
              <th>Total</th>
              <th>Reviews</th>
              <th>Favs</th>
              <th>Overdue</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="muted" style={{ padding: 12 }}>
                  Loading…
                </td>
              </tr>
            )}
            {!loading && data.items.length === 0 && (
              <tr>
                <td colSpan={8} className="muted" style={{ padding: 12 }}>
                  No users.
                </td>
              </tr>
            )}
            {data.items.map((u) => (
              <tr key={u.id}>
                <td>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <div
                      className="avatar"
                      style={{
                        width: 24,
                        height: 24,
                        backgroundImage: u.avatarUrl
                          ? `url(${u.avatarUrl})`
                          : undefined,
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 600 }}>{u.username}</div>
                      {u.displayName && (
                        <small className="muted">{u.displayName}</small>
                      )}
                    </div>
                  </div>
                </td>
                <td>{u.role}</td>
                <td>{u.borrowsActive}</td>
                <td>{u.borrowsTotal}</td>
                <td>{u.reviewsCount}</td>
                <td>{u.favoritesCount}</td>
                <td>{u.overdueActive ? "⚠️" : ""}</td>
                <td>
                  <Link
                    to={`/admin/users/${u.id}`}
                    className="button secondary"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Simple pager */}
      <div className="row" style={{ justifyContent: "flex-end", marginTop: 8 }}>
        <button
          className="button secondary"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          Prev
        </button>
        <div className="chip">Page {page}</div>
        <button
          className="button secondary"
          onClick={() =>
            setPage((p) =>
              data.items.length < (data.pageSize || 20) ? p : p + 1
            )
          }
          disabled={data.items.length < (data.pageSize || 20)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
