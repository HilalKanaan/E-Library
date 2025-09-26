// src/admin-layout.jsx
import React from "react";
import { NavLink, Outlet } from "react-router-dom";

export default function AdminLayout() {
  return (
    <div className="card" style={{ padding: 0 }}>
      {/* Sub-nav */}
      <div
        style={{
          display: "flex",
          gap: 8,
          padding: 12,
          borderBottom: "1px solid rgba(255,255,255,.35)",
          flexWrap: "wrap",
        }}
      >
        <NavLink
          to="/admin/overview"
          className={({ isActive }) =>
            "chip " + (isActive ? "chip-active" : "")
          }
        >
          Dashboard
        </NavLink>

        <NavLink
          to="/admin/users"
          className={({ isActive }) =>
            "chip " + (isActive ? "chip-active" : "")
          }
        >
          Users
        </NavLink>

        <NavLink
          to="/admin/books"
          className={({ isActive }) =>
            "chip " + (isActive ? "chip-active" : "")
          }
        >
          Books
        </NavLink>

        <NavLink
          to="/admin/authors"
          className={({ isActive }) =>
            "chip " + (isActive ? "chip-active" : "")
          }
        >
          Authors
        </NavLink>
      </div>

      {/* Content */}
      <div style={{ padding: 16 }}>
        <Outlet />
      </div>
    </div>
  );
}
