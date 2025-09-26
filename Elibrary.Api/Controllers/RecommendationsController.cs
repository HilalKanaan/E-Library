// Elibrary.Api/Controllers/RecommendationsController.cs
using Elibrary.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Elibrary.Api.Controllers;

[ApiController]
[Route("api/recommendations")]
public class RecommendationsController : ControllerBase
{
    private readonly AppDb _db;
    public RecommendationsController(AppDb db) => _db = db;

    // GET /api/recommendations/me?take=24
    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> ForMe([FromQuery] int take = 24)
    {
        // read user id from JWT "sub"/NameIdentifier — your pipeline sets it there already
        var uidClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
                     ?? User.FindFirst("sub")
                     ?? User.FindFirst("id");
        if (uidClaim is null || !Guid.TryParse(uidClaim.Value, out var userId))
            return Unauthorized();

        // Books the user has interacted with (avoid recommending them)
        var seenIds = await _db.UserEvents
            .Where(e => e.UserId == userId)
            .Select(e => e.BookId)
            .Distinct()
            .ToListAsync();
        var seen = new HashSet<Guid>(seenIds);

        // A) From authors I follow (newer first)
        var qFollow = from f in _db.AuthorFollows.Where(f => f.UserId == userId)
                      join b in _db.Books.AsNoTracking() on f.AuthorId equals b.AuthorId
                      where !seen.Contains(b.Id)
                      orderby b.PublishedYear descending
                      select b;

        // B) From genres of my favorites (rank by rating + tiny freshness bump)
        var favGenres = _db.Favorites
            .Where(x => x.UserId == userId)
            .Select(x => x.Book.Genre)
            .Distinct();

        var qGenre = _db.Books.AsNoTracking()
            .Where(b => favGenres.Contains(b.Genre) && !seen.Contains(b.Id))
            .Select(b => new
            {
                Book = b,
                Score = (b.Reviews.Select(r => (double?)r.Rating).Average() ?? 0) * 0.7
                        + (b.PublishedYear) * 0.003 // PublishedYear is non-nullable int
            })
            .OrderByDescending(x => x.Score)
            .Select(x => x.Book);

        // C) Trending (last 30 days) using borrows + rating
        var since = DateTime.UtcNow.AddDays(-30);

        var trendingAgg = await _db.Borrows
            .Where(br => br.BorrowedAt >= since)
            .GroupBy(br => br.BookId)
            .Select(g => new
            {
                BookId = g.Key,
                Borrows = g.Count(),
                Avg = _db.Reviews
                         .Where(r => r.BookId == g.Key)
                         .Select(r => (double?)r.Rating)
                         .Average() ?? 0
            })
            .OrderByDescending(x => x.Borrows * 0.7 + x.Avg * 0.3)
            .Take(50)
            .ToListAsync();

        var trendBookIds = trendingAgg.Select(t => t.BookId).ToList();
        var qTrend = _db.Books.AsNoTracking()
            .Where(b => trendBookIds.Contains(b.Id) && !seen.Contains(b.Id));

        // Merge without duplicates, bias towards follow & genre first
        var picked = new List<Models.Book>();

        async Task TakeUniqueAsync(IQueryable<Models.Book> q, int n)
        {
            if (picked.Count >= take) return;
            var subset = await q.Take(n * 2).ToListAsync(); // fetch a bit extra to account for dedupe
            foreach (var b in subset)
            {
                if (picked.Count >= take) break;
                if (seen.Contains(b.Id)) continue;
                if (picked.Any(x => x.Id == b.Id)) continue;
                picked.Add(b);
            }
        }

        await TakeUniqueAsync(qFollow, 12);
        await TakeUniqueAsync(qGenre, 12);
        await TakeUniqueAsync(qTrend, 24);

        return Ok(new { items = picked.Take(take).ToList() });
    }

    // GET /api/recommendations/similar/{bookId}?take=12
    // Heuristic for details page: same author/genre, high rating, slight freshness
    [HttpGet("similar/{bookId:guid}")]
    public async Task<IActionResult> Similar(Guid bookId, [FromQuery] int take = 12)
    {
        var src = await _db.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == bookId);
        if (src is null) return NotFound();

        var q = _db.Books.AsNoTracking()
            .Where(b => b.Id != src.Id && (b.AuthorId == src.AuthorId || b.Genre == src.Genre))
            .Select(b => new
            {
                Book = b,
                Score =
                    (b.AuthorId == src.AuthorId ? 1.0 : 0.0) * 1.0 +
                    (b.Genre == src.Genre ? 0.5 : 0.0) +
                    ((b.Reviews.Select(r => (double?)r.Rating).Average() ?? 0) / 5.0) * 0.5 +
                    (b.PublishedYear / 3000.0) * 0.1   // PublishedYear is int
            })
            .OrderByDescending(x => x.Score)
            .Take(take)
            .Select(x => x.Book);

        var items = await q.ToListAsync();
        return Ok(new { items });
    }
}
