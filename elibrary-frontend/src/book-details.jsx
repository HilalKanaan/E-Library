import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  getBookDetails,
  listReviews,
  upsertReview,
  favoriteIds,
  addFavorite,
  removeFavorite,
  borrow as borrowApi,
  borrowStatus,
} from "./api.js";

function Stars({ value }) {
  const full = Math.round(value || 0);
  const label = value?.toFixed ? value.toFixed(1) : `${value ?? 0}`;
  return (
    <span className="badge" title={label}>
      {"★".repeat(full)}
      {"☆".repeat(5 - full)}
    </span>
  );
}

function fmtDate(d) {
  try {
    return new Date(d).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function BookDetails({ user }) {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");

  const [isFav, setIsFav] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [borrowBusy, setBorrowBusy] = useState(false);
  const [borrowMsg, setBorrowMsg] = useState("");

  const [status, setStatus] = useState({ borrowed: false, borrow: null });

  async function load() {
    const b = await getBookDetails(id);
    setBook(b);
    const r = await listReviews(id);
    setReviews(r);
  }

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const ids = await favoriteIds();
        if (!ignore) setIsFav(ids.includes(id));
      } catch {}
    })();
    return () => {
      ignore = true;
    };
  }, [id]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!user) {
          if (alive) setStatus({ borrowed: false, borrow: null });
          return;
        }
        const s = await borrowStatus(id);
        if (alive) setStatus(s);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, [id, user]);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    try {
      await upsertReview(id, Number(rating), comment);
      setMsg("Review saved");
      setComment("");
      await load();
    } catch {
      setMsg("Failed to save review (are you logged in?)");
    }
  }

  async function toggleFav() {
    if (favBusy) return;
    setFavBusy(true);
    try {
      if (isFav) {
        await removeFavorite(id);
        setIsFav(false);
      } else {
        await addFavorite(id);
        setIsFav(true);
      }
    } finally {
      setFavBusy(false);
    }
  }

  async function onBorrow() {
    if (borrowBusy || status.borrowed || (book?.availableCopies ?? 0) <= 0)
      return;
    setBorrowMsg("");
    setBorrowBusy(true);
    try {
      const res = await borrowApi(id);
      const dueAt = res?.dueAt || res?.dueDate || null;
      setBorrowMsg(dueAt ? `Borrowed! Due on ${fmtDate(dueAt)}.` : "Borrowed!");
      const s = await borrowStatus(id);
      setStatus(s);
      // refresh book to update availableCopies immediately
      await load();
    } catch (e) {
      const text = e?.message || "Could not borrow";
      setBorrowMsg(text);
      try {
        const s = await borrowStatus(id);
        setStatus(s);
      } catch {}
    } finally {
      setBorrowBusy(false);
    }
  }

  if (!book) return <div className="card">Loading…</div>;

  const available = (book.availableCopies ?? 0) > 0;
  const copiesLeft = Math.max(0, book.availableCopies ?? 0);
  const totalCopies = book.totalCopies ?? 0;

  return (
    <div className="card">
      <div
        style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 20 }}
      >
        <div
          className="cover"
          style={{
            borderRadius: 12,
            backgroundImage: `url("${book.coverUrl || ""}")`,
          }}
        />
        <div>
          {/* Title row + actions */}
          <div
            className="row"
            style={{
              justifyContent: "space-between",
              alignItems: "start",
              gap: 12,
            }}
          >
            <h2 style={{ marginBottom: 6 }}>{book.title}</h2>
            <div className="row" style={{ gap: 8 }}>
              <button
                onClick={toggleFav}
                disabled={favBusy}
                className={`button ${isFav ? "" : "secondary"}`}
                title={isFav ? "Remove from favorites" : "Add to favorites"}
                aria-label={
                  isFav ? "Remove from favorites" : "Add to favorites"
                }
              >
                {isFav ? "♥ Favorited" : "♡ Favorite"}
              </button>
              <button
                onClick={onBorrow}
                disabled={borrowBusy || status.borrowed || !available}
                className="button"
                title={
                  status.borrowed
                    ? "Already borrowed"
                    : available
                    ? "Borrow this book"
                    : "Unavailable"
                }
              >
                {status.borrowed
                  ? "Borrowed"
                  : !available
                  ? "Unavailable"
                  : borrowBusy
                  ? "Borrowing…"
                  : "Borrow"}
              </button>
            </div>
          </div>

          {/* Meta row */}
          <div className="row" style={{ gap: 20, flexWrap: "wrap" }}>
            <div>
              <b>Author:</b> {book.author}
            </div>
            <div>
              <b>Genre:</b> {book.genre || "-"}
            </div>
            <div>
              <b>Rating:</b> <Stars value={book.avgRating || 0} />{" "}
              <small>({book.reviewsCount || 0})</small>
            </div>
            {/* Availability indicator */}
            <div>
              <b>Availability:</b>{" "}
              <span
                className="badge"
                style={{
                  background: available
                    ? "rgba(46, 204, 113, .15)"
                    : "rgba(231, 76, 60, .15)",
                  color: available ? "#2ecc71" : "#e74c3c",
                  border: "1px solid",
                  borderColor: available
                    ? "rgba(46, 204, 113, .35)"
                    : "rgba(231, 76, 60, .35)",
                }}
              >
                {available ? "Available" : "Not available"} · {copiesLeft} /{" "}
                {totalCopies}
              </span>
            </div>
          </div>

          {status.borrowed && status.borrow?.dueAt && (
            <div style={{ marginTop: 8 }}>
              <span className="badge">Due {fmtDate(status.borrow.dueAt)}</span>
            </div>
          )}

          {borrowMsg && (
            <div style={{ marginTop: 8 }}>
              <small>{borrowMsg}</small>
            </div>
          )}

          {book.description && (
            <p style={{ marginTop: 8 }}>{book.description}</p>
          )}
        </div>
      </div>

      <h3 style={{ marginTop: 16 }}>Reviews</h3>
      <div>
        {reviews.length === 0 && <small>No reviews yet.</small>}
        {reviews.map((r) => (
          <div
            key={r.id}
            className="card"
            style={{ margin: "10px 0", padding: "12px" }}
          >
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="avatar" style={{ width: 28, height: 28 }} />
                <b>{r.username}</b> <Stars value={r.rating} />
              </div>
              <small>{new Date(r.createdAt).toLocaleString()}</small>
            </div>
            {r.comment && <p style={{ marginTop: 6 }}>{r.comment}</p>}
          </div>
        ))}
      </div>

      {user ? (
        <form onSubmit={submit} className="row" style={{ marginTop: 12 }}>
          <select value={rating} onChange={(e) => setRating(e.target.value)}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </select>
          <input
            placeholder="Optional comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            style={{ flex: 1 }}
          />
          <button className="button">Save Review</button>
          {msg && <small>{msg}</small>}
        </form>
      ) : (
        <small>Login to leave a review.</small>
      )}
    </div>
  );
}
