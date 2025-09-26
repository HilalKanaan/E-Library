// src/FavoriteButton.jsx
import React, { useState } from "react";

import { addFavorite, removeFavorite } from "./api";

/** Use size="icon" for the small circle on thumbnails */
export default function FavoriteButton({
  bookId,
  initial = false,
  size = "icon",
}) {
  const [fav, setFav] = useState(!!initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      if (fav) await removeFavorite(bookId);
      else await addFavorite(bookId);
      setFav(!fav);
    } finally {
      setBusy(false);
    }
  }

  if (size === "icon") {
    return (
      <button
        onClick={toggle}
        disabled={busy}
        className="fav-icon-btn"
        aria-label={fav ? "Remove from favorites" : "Add to favorites"}
        title={fav ? "Favorited" : "Favorite"}
      >
        {fav ? "♥" : "♡"}
      </button>
    );
  }

  // fallback (not used on the grid)
  return (
    <button
      onClick={toggle}
      disabled={busy}
      className={`border backdrop-blur-md shadow ${
        fav ? "bg-rose-500 text-white" : "bg-white/70 dark:bg-white/10"
      } ${
        size === "sm"
          ? "px-3 py-1.5 text-sm rounded-full"
          : "px-4 py-2 text-base rounded-xl"
      }`}
      aria-label={fav ? "Remove from favorites" : "Add to favorites"}
    >
      {fav ? "♥ Favorited" : "♡ Favorite"}
    </button>
  );
}
