using System.Security.Claims;
using Elibrary.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Elibrary.Api.Services;   // EventLogger

namespace Elibrary.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class FavoritesController : ControllerBase
{
    private readonly AppDb _db;
    private readonly EventLogger _events;

    public FavoritesController(AppDb db, EventLogger events)
    {
        _db = db;
        _events = events;
    }

    private Guid CurrentUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/favorites  (paged list with book info)
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int page = 1, [FromQuery] int pageSize = 24)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var uid = CurrentUserId();
        var q = _db.Favorites
            .AsNoTracking()
            .Where(f => f.UserId == uid)
            .OrderByDescending(f => f.CreatedAt);

        var items = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(f => new
            {
                f.BookId,
                Title = f.Book.Title,
                CoverUrl = f.Book.CoverUrl,
                // prefer denormalized Book.Author string; fall back to AuthorEntity.Name
                AuthorName = f.Book.Author ?? (f.Book.AuthorEntity != null ? f.Book.AuthorEntity.Name : null)
            })
            .ToListAsync();

        var total = await q.CountAsync();
        return Ok(new { items, total, page, pageSize });
    }

    // GET /api/favorites/ids  (for quick "is favorite" checks)
    [HttpGet("ids")]
    public async Task<IActionResult> Ids()
    {
        var uid = CurrentUserId();
        var ids = await _db.Favorites
            .AsNoTracking()
            .Where(f => f.UserId == uid)
            .Select(f => f.BookId)
            .ToListAsync();

        return Ok(ids);
    }

    // POST /api/favorites/{bookId}
    [HttpPost("{bookId:guid}")]
    public async Task<IActionResult> Add(Guid bookId)
    {
        var uid = CurrentUserId();

        // Make sure the book exists (prevents FK errors)
        var bookExists = await _db.Books.AnyAsync(b => b.Id == bookId);
        if (!bookExists) return NotFound("Book not found.");

        var exists = await _db.Favorites.AnyAsync(f => f.UserId == uid && f.BookId == bookId);
        if (!exists)
        {
            _db.Favorites.Add(new Models.Favorite
            {
                UserId = uid,
                BookId = bookId,
                CreatedAt = DateTime.UtcNow
            });

            await _db.SaveChangesAsync();

            // 🔹 log preference signal for recommendations
            await _events.Log(uid, bookId, "favorite", 1.0);
        }

        return NoContent();
    }

    // DELETE /api/favorites/{bookId}
    [HttpDelete("{bookId:guid}")]
    public async Task<IActionResult> Remove(Guid bookId)
    {
        var uid = CurrentUserId();

        var entity = await _db.Favorites
            .FirstOrDefaultAsync(f => f.UserId == uid && f.BookId == bookId);

        if (entity is null) return NotFound();

        _db.Favorites.Remove(entity);
        await _db.SaveChangesAsync();

        // 🔹 optional negative/neutral signal on unfavorite
        await _events.Log(uid, bookId, "unfavorite", -0.5);

        return NoContent();
    }
}
