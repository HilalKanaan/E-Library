// Elibrary.Api/Controllers/AdminUsersController.cs
using Elibrary.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Elibrary.Api.Controllers;

[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/admin/users")] // final path: /api/admin/users
public class AdminUsersController : ControllerBase
{
    private readonly AppDb _db;
    public AdminUsersController(AppDb db) => _db = db;

    // GET /api/admin/users/ping
    [HttpGet("ping")]
    public IActionResult Ping() => Ok(new { ok = true, ts = DateTime.UtcNow });

    // GET /api/admin/users?q=&page=1&pageSize=20
    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] string? q = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var query = _db.Users.AsQueryable();

        if (!string.IsNullOrWhiteSpace(q))
        {
            var s = q.Trim().ToLower();
            query = query.Where(u =>
                u.Username.ToLower().Contains(s) ||
                (u.DisplayName != null && u.DisplayName.ToLower().Contains(s)));
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderBy(u => u.Username)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,
                u.Username,
                u.DisplayName,
                u.Role,
                u.AvatarUrl,

                // quick per-user aggregates
                borrowsActive = _db.Borrows.Count(b => b.UserId == u.Id && b.ReturnedAt == null),
                borrowsTotal = _db.Borrows.Count(b => b.UserId == u.Id),
                reviewsCount = _db.Reviews.Count(r => r.UserId == u.Id),
                favoritesCount = _db.Favorites.Count(f => f.UserId == u.Id)
            })
            .ToListAsync();

        return Ok(new { total, page, pageSize, items });
    }

    // GET /api/admin/users/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Details(Guid id)
    {
        var user = await _db.Users
            .Where(u => u.Id == id)
            .Select(u => new
            {
                u.Id,
                u.Username,
                u.DisplayName,
                u.Role,
                u.AvatarUrl,
                u.Bio
            })
            .FirstOrDefaultAsync();

        if (user == null) return NotFound();

        const int loanDays = 14;

        var activeBorrows = await _db.Borrows
            .Where(b => b.UserId == id && b.ReturnedAt == null)
            .OrderByDescending(b => b.BorrowedAt)
            .Select(b => new
            {
                b.Id,
                b.BookId,
                bookTitle = b.Book.Title,
                bookAuthor = b.Book.Author,
                b.BorrowedAt,
                b.RenewalsCount,
                dueDate = b.BorrowedAt.AddDays(loanDays)
            })
            .ToListAsync();

        var borrowHistory = await _db.Borrows
            .Where(b => b.UserId == id && b.ReturnedAt != null)
            .OrderByDescending(b => b.ReturnedAt)
            .Take(50)
            .Select(b => new
            {
                b.Id,
                b.BookId,
                bookTitle = b.Book.Title,
                bookAuthor = b.Book.Author,
                b.BorrowedAt,
                b.ReturnedAt,
                b.RenewalsCount
            })
            .ToListAsync();

        var reviews = await _db.Reviews
            .Where(r => r.UserId == id)
            .OrderByDescending(r => r.CreatedAt)
            .Take(20)
            .Select(r => new
            {
                r.Id,
                r.BookId,
                bookTitle = r.Book.Title,
                r.Rating,
                r.Comment,
                r.CreatedAt
            })
            .ToListAsync();

        var favorites = await _db.Favorites
            .Where(f => f.UserId == id)
            .OrderByDescending(f => f.CreatedAt)
            .Take(24)
            .Select(f => new
            {
                f.BookId,
                title = f.Book.Title,
                author = f.Book.Author,
                coverUrl = f.Book.CoverUrl
            })
            .ToListAsync();

        // summary stats
        var totalBorrows = await _db.Borrows.CountAsync(b => b.UserId == id);
        var reviewsCount = await _db.Reviews.CountAsync(r => r.UserId == id);
        var favoritesCount = await _db.Favorites.CountAsync(f => f.UserId == id);

        return Ok(new
        {
            user,
            stats = new
            {
                activeCount = activeBorrows.Count,
                totalBorrows,
                reviewsCount,
                favoritesCount
            },
            activeBorrows,
            borrowHistory,
            reviews,
            favorites
        });
    }
}
