// src/settings.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  loadSettings,
  saveSettings,
  applyTheme,
  applyCompact,
} from "./settings-store";
import { getMyProfile } from "./api";

export default function Settings() {
  const [s, setS] = useState(loadSettings());
  const [profile, setProfile] = useState(null);

  // load current profile (read-only here; edits still in Profile page)
  useEffect(() => {
    (async () => {
      try {
        const me = await getMyProfile();
        setProfile(me);
      } catch {}
    })();
  }, []);

  // Persist + apply side effects
  useEffect(() => {
    saveSettings(s);
    applyTheme(s.theme);
    applyCompact(s.compact);
  }, [s]);

  const set = (path, value) =>
    setS((prev) => {
      const clone = structuredClone
        ? structuredClone(prev)
        : JSON.parse(JSON.stringify(prev));
      let ref = clone;
      for (let i = 0; i < path.length - 1; i++) ref = ref[path[i]];
      ref[path[path.length - 1]] = value;
      return clone;
    });

  // tiny helpers
  const RowToggle = ({ id, label }) => (
    <label className="row" style={{ justifyContent: "space-between" }}>
      <span>{label}</span>
      <input
        type="checkbox"
        checked={!!s.rows[id]}
        onChange={(e) => set(["rows", id], e.target.checked)}
      />
    </label>
  );

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 880, margin: "24px auto" }}>
        <h2>Settings</h2>

        {/* Profile summary */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Account</b>
          <div className="row" style={{ alignItems: "center", marginTop: 10 }}>
            <div
              className="avatar"
              style={{
                width: 56,
                height: 56,
                backgroundImage: profile?.avatarUrl
                  ? `url(${profile.avatarUrl})`
                  : undefined,
              }}
            >
              {!profile?.avatarUrl && (profile?.displayName || "?").slice(0, 1)}
            </div>
            <div style={{ marginLeft: 10 }}>
              <div style={{ fontWeight: 700 }}>
                {profile?.displayName || profile?.username || "—"}
              </div>
              <small className="muted">
                Role: {profile?.role || "User"} • Username:{" "}
                {profile?.username || "—"}
              </small>
            </div>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <a className="button secondary" href="/me">
              Edit profile
            </a>
          </div>
        </section>

        {/* Appearance */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Appearance</b>
          <div className="row" style={{ marginTop: 10, gap: 16 }}>
            <label>
              Theme
              <select
                style={{ marginLeft: 10 }}
                value={s.theme}
                onChange={(e) => set(["theme"], e.target.value)}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>

            <label className="row" style={{ marginLeft: 16 }}>
              <input
                type="checkbox"
                checked={s.compact}
                onChange={(e) => set(["compact"], e.target.checked)}
              />
              <span className="ml-2">Compact UI</span>
            </label>
          </div>
        </section>

        {/* Home rows */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Home screen</b>
          <div
            className="grid"
            style={{ gridTemplateColumns: "repeat(2, 1fr)", marginTop: 10 }}
          >
            <RowToggle id="recs" label="Recommended for you" />
            <RowToggle id="popular" label="Popular" />
            <RowToggle id="new" label="New releases" />
            <RowToggle id="following" label="From authors you follow" />
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <label>
              Cards per step (row arrows)
              <input
                type="number"
                min={1}
                max={8}
                value={s.home.cardsPerStep}
                onChange={(e) =>
                  set(
                    ["home", "cardsPerStep"],
                    Math.max(1, Math.min(8, +e.target.value || 1))
                  )
                }
                style={{ width: 80, marginLeft: 10 }}
              />
            </label>
          </div>
        </section>

        {/* Recommendations */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Recommendations</b>
          <div className="row" style={{ marginTop: 10 }}>
            <label className="row">
              <input
                type="checkbox"
                checked={s.recs.enabled}
                onChange={(e) => set(["recs", "enabled"], e.target.checked)}
              />
              <span className="ml-2">Enable personalized recommendations</span>
            </label>
          </div>
          <small className="muted">
            Turning this off hides the “Recommended for you” row and stops
            sending new interaction signals (favorite/borrow/view) for
            personalization.
          </small>
        </section>

        {/* Notifications */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Notifications</b>
          <div className="row" style={{ marginTop: 10, gap: 18 }}>
            <label className="row">
              <input
                type="checkbox"
                checked={s.notifications.enabled}
                onChange={(e) =>
                  set(["notifications", "enabled"], e.target.checked)
                }
              />
              <span className="ml-2">Enable in-app notifications</span>
            </label>

            <label>
              Polling interval (seconds)
              <input
                type="number"
                min={10}
                max={600}
                value={s.notifications.pollSeconds}
                onChange={(e) =>
                  set(
                    ["notifications", "pollSeconds"],
                    Math.max(10, Math.min(600, +e.target.value || 30))
                  )
                }
                style={{ width: 90, marginLeft: 10 }}
              />
            </label>
          </div>
          <small className="muted">
            This changes how often the bell checks for new notifications.
          </small>
        </section>

        {/* Privacy */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Privacy</b>
          <div className="row" style={{ marginTop: 10 }}>
            <label className="row">
              <input
                type="checkbox"
                checked={s.privacy.publicProfile}
                onChange={(e) =>
                  set(["privacy", "publicProfile"], e.target.checked)
                }
              />
              <span className="ml-2">
                Allow my profile to be visible to others
              </span>
            </label>
          </div>
        </section>

        {/* Data tools */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Data</b>
          <div className="row" style={{ marginTop: 10, gap: 10 }}>
            <button
              className="button secondary"
              onClick={() => {
                const blob = new Blob([JSON.stringify(s, null, 2)], {
                  type: "application/json",
                });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = "elibrary-settings.json";
                a.click();
              }}
            >
              Export settings
            </button>

            <label className="button secondary" style={{ cursor: "pointer" }}>
              Import settings
              <input
                type="file"
                accept="application/json"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const imported = JSON.parse(text);
                    setS((prev) => ({ ...prev, ...imported }));
                  } catch {
                    alert("Invalid settings file.");
                  } finally {
                    e.target.value = "";
                  }
                }}
              />
            </label>

            <button
              className="button danger"
              onClick={() => {
                if (!confirm("Reset all settings to defaults?")) return;
                setS(loadSettings()); // load() merges defaults; to force pure defaults:
                setS({ ...loadSettings(), ...JSON.parse(JSON.stringify({})) }); // no-op to trigger effect
              }}
            >
              Reset to defaults
            </button>
          </div>
        </section>

        {/* Danger area (links / placeholders) */}
        <section className="card" style={{ marginTop: 12 }}>
          <b>Danger zone</b>
          <div className="row" style={{ marginTop: 10, gap: 10 }}>
            <a className="button secondary" href="/me">
              Change password (in Profile)
            </a>
            {/* If you wire a “delete my account” endpoint, link it here */}
          </div>
        </section>
      </div>
    </div>
  );
}
