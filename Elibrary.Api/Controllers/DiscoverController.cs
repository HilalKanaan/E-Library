// Elibrary.Api/Controllers/DiscoverController.cs
using Elibrary.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Elibrary.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DiscoverController : ControllerBase
{
    private readonly AppDb _db;
    public DiscoverController(AppDb db) => _db = db;

    // Small projection the frontend expects on cards
    private static IQueryable<object> ProjectBookLite(IQueryable<Models.Book> q) =>
        q.Select(b => new
        {
            b.Id,
            b.Isbn,
            b.Title,
            b.Author,          // denormalized name you already use on the cards
            b.Genre,
            b.PublishedYear,
            b.CoverUrl,
            b.TotalCopies,
            b.AvailableCopies,
            AverageRating = Math.Round(b.Reviews.Select(r => (double?)r.Rating).Average() ?? 0.0, 2),
            ReviewsCount = b.Reviews.Count()
        });

    // GET /api/discover/new?limit=24
    [HttpGet("new")]
    public async Task<IActionResult> New([FromQuery] int limit = 24)
    {
        limit = Math.Clamp(limit, 1, 200);

        var items = await ProjectBookLite(
                _db.Books.AsNoTracking()
                    .OrderByDescending(b => b.PublishedYear) // <- no ?? 0
                    .ThenBy(b => b.Title)
                    .Take(limit)
            )
            .ToListAsync();

        return Ok(new { title = "New & Noteworthy", items });
    }



    // GET /api/discover/most-reviewed?days=30&limit=24
    [HttpGet("most-reviewed")]
    public async Task<IActionResult> MostReviewed([FromQuery] int days = 30, [FromQuery] int limit = 24)
    {
        limit = Math.Clamp(limit, 1, 200);
        var since = DateTime.UtcNow.AddDays(-Math.Max(1, days));

        // count only recent reviews in the window
        var q = _db.Books.AsNoTracking().Select(b => new
        {
            Book = b,
            RecentReviews = _db.Reviews.Count(r => r.BookId == b.Id && r.CreatedAt >= since)
        });

        var items = await q
            .OrderByDescending(x => x.RecentReviews)
            .ThenByDescending(x => x.Book.Reviews.Count())
            .Select(x => new
            {
                x.Book.Id,
                x.Book.Isbn,
                x.Book.Title,
                x.Book.Author,
                x.Book.Genre,
                x.Book.PublishedYear,
                x.Book.CoverUrl,
                x.Book.TotalCopies,
                x.Book.AvailableCopies,
                AverageRating = Math.Round(x.Book.Reviews.Select(r => (double?)r.Rating).Average() ?? 0.0, 2),
                ReviewsCount = x.Book.Reviews.Count(),
                RecentReviews = x.RecentReviews
            })
            .Take(limit)
            .ToListAsync();

        return Ok(new { title = "Most Reviewed", items });
    }

    // GET /api/discover/underrated?minRating=4.3&maxReviews=20&limit=24
    [HttpGet("underrated")]
    public async Task<IActionResult> Underrated([FromQuery] double minRating = 4.3, [FromQuery] int maxReviews = 20, [FromQuery] int limit = 24)
    {
        limit = Math.Clamp(limit, 1, 200);
        minRating = Math.Max(0, Math.Min(5, minRating));
        maxReviews = Math.Max(1, maxReviews);

        var q = _db.Books.AsNoTracking().Select(b => new
        {
            Book = b,
            Avg = b.Reviews.Select(r => (double?)r.Rating).Average() ?? 0.0,
            Cnt = b.Reviews.Count()
        });

        var items = await q
            .Where(x => x.Avg >= minRating && x.Cnt <= maxReviews)
            .OrderByDescending(x => x.Avg)
            .ThenBy(x => x.Cnt)
            .Select(x => new
            {
                x.Book.Id,
                x.Book.Isbn,
                x.Book.Title,
                x.Book.Author,
                x.Book.Genre,
                x.Book.PublishedYear,
                x.Book.CoverUrl,
                x.Book.TotalCopies,
                x.Book.AvailableCopies,
                AverageRating = Math.Round(x.Avg, 2),
                ReviewsCount = x.Cnt
            })
            .Take(limit)
            .ToListAsync();

        return Ok(new { title = "Underrated Gems", items });
    }

    // GET /api/discover/trending?days=7&limit=24
    [HttpGet("trending")]
    public async Task<IActionResult> Trending([FromQuery] int days = 7, [FromQuery] int limit = 24)
    {
        limit = Math.Clamp(limit, 1, 200);
        var since = DateTime.UtcNow.AddDays(-Math.Max(1, days));

        // Score = 3*recent borrows + 2*recent favorites + 1.5*recent reviews + 0.1*avgRating
        // This is all server-side translated by EF via subqueries.
        var q = _db.Books.AsNoTracking().Select(b => new
        {
            Book = b,
            RecentBorrows = _db.Borrows.Count(br => br.BookId == b.Id && br.BorrowedAt >= since),
            RecentFavorites = _db.Favorites.Count(f => f.BookId == b.Id && f.CreatedAt >= since),
            RecentReviews = _db.Reviews.Count(r => r.BookId == b.Id && r.CreatedAt >= since),
            Avg = b.Reviews.Select(r => (double?)r.Rating).Average() ?? 0.0,
            Cnt = b.Reviews.Count()
        });

        var items = await q
            .Select(x => new
            {
                x.Book.Id,
                x.Book.Isbn,
                x.Book.Title,
                x.Book.Author,
                x.Book.Genre,
                x.Book.PublishedYear,
                x.Book.CoverUrl,
                x.Book.TotalCopies,
                x.Book.AvailableCopies,
                AverageRating = Math.Round(x.Avg, 2),
                ReviewsCount = x.Cnt,
                Score = 3.0 * x.RecentBorrows + 2.0 * x.RecentFavorites + 1.5 * x.RecentReviews + 0.1 * x.Avg
            })
            .OrderByDescending(x => x.Score)
            .ThenByDescending(x => x.AverageRating)
            .Take(limit)
            .ToListAsync();

        return Ok(new { title = "Trending", items = items });
    }

    // GET /api/discover/genres  (for left-rail chips)
    [HttpGet("genres")]
    public async Task<IActionResult> Genres()
    {
        var genres = await _db.Books.AsNoTracking()
            .Select(b => b.Genre)
            .Where(g => g != null && g != "")
            .Distinct()
            .OrderBy(g => g)
            .ToListAsync();

        return Ok(genres);
    }
}
