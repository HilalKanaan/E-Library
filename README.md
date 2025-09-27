# 📚 E-Library

A modern full-stack **digital library system** with borrowing, reviews, favorites, recommendations, and admin management.

## 🚀 Tech Stack
- **Backend:** ASP.NET Core 8 Web API + EF Core + SQLite
- **Frontend:** React + Vite
- **Auth:** JWT (Bearer) with roles (`User`, `Admin`)
- **DB:** SQLite (lightweight for demo; portable to SQL Server/MySQL)

---

## ✨ Features

### 👤 Users
- Register / Login with JWT auth
- Browse and search books
- See availability & number of copies
- Borrow / return / renew books
- Leave **reviews & ratings** (1–5 stars)
- Add/remove **favorites**
- Follow authors & get **notifications**
- Discover page with filters: genre, year, availability
- Personalized recommendations

### 📚 Books
- Netflix-style **rows** (Popular, New Releases, Recommended, etc.)
- Book detail page with:
  - Availability status + available copies
  - Borrow button (disabled when unavailable or already borrowed)
  - Reviews & ratings summary
  - Favorite toggle

### ✍️ Authors
- Profiles with photo & stats
- Follow/unfollow authors
- “Trending authors” sidebar

### 🔔 Notifications
- Bell icon with unread counter
- Book/author events trigger notifications
- Mark one or all as read

### 🛠️ Admin
- Dashboard with KPIs (borrows, favorites, users, etc.)
- CRUD for books & authors
- Manage users with activity overview
- Default Accounts:
Admin: admin / admin123

---



---

## 🛠️ Running Locally

### Backend (API)
```bash
cd Elibrary.Api
dotnet ef database update   # apply migrations
dotnet run
