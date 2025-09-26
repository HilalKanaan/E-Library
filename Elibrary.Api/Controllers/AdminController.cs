using Elibrary.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Elibrary.Api.Controllers;

[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AppDb _db;
    public AdminController(AppDb db) => _db = db;

    // GET /api/admin/overview?days=30
    [HttpGet("overview")]
    public async Task<IActionResult> Overview([FromQuery] int days = 30)
    {
        days = Math.Max(1, Math.Abs(days));
        var since = DateTime.UtcNow.AddDays(-days);

        int totalUsers = await _db.Users.CountAsync();
        int totalBooks = await _db.Books.CountAsync();
        int totalBorrows = await _db.Borrows.CountAsync();
        int activeBorrows = await _db.Borrows.CountAsync(b => b.ReturnedAt == null);
        int reviewsCount = await _db.Reviews.CountAsync();

        var recentBorrows = await _db.Borrows
            .Where(b => b.BorrowedAt >= since)
            .OrderByDescending(b => b.BorrowedAt)
            .Take(10)
            .Select(b => new
            {
                b.Id,
                b.BookId,
                bookTitle = b.Book.Title,
                userId = b.UserId,
                username = b.User.Username,
                b.BorrowedAt,
                dueDate = b.BorrowedAt.AddDays(14),
                b.ReturnedAt
            })
            .ToListAsync();

        var topBooks = await _db.Borrows
            .Where(b => b.BorrowedAt >= since)
            .GroupBy(b => new { b.BookId, b.Book.Title })
            .Select(g => new { bookId = g.Key.BookId, title = g.Key.Title, count = g.Count() })
            .OrderByDescending(x => x.count)
            .Take(5)
            .ToListAsync();

        return Ok(new
        {
            totals = new { totalUsers, totalBooks, totalBorrows, activeBorrows, reviewsCount },
            recentBorrows,
            topBooks
        });
    }
}
