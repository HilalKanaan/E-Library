using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Elibrary.Api.Data;
using Elibrary.Api.DTOs;
using Elibrary.Api.Models;

namespace Elibrary.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BooksController : ControllerBase
{
    private readonly AppDb _db;
    public BooksController(AppDb db) { _db = db; }

    private static string Norm(string? s) => (s ?? "").Trim().ToLowerInvariant();

    // GET /api/books
    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] string? q,
        [FromQuery] string? author,
        [FromQuery] string? genre,
        [FromQuery] bool availableOnly = false,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var queryable = _db.Books.AsNoTracking().AsQueryable();

        // search
        if (!string.IsNullOrWhiteSpace(q))
        {
            var t = q.Trim();
            queryable = queryable.Where(b =>
                EF.Functions.Like(EF.Functions.Collate(b.Title, "NOCASE"), $"%{t}%") ||
                EF.Functions.Like(EF.Functions.Collate(b.Author, "NOCASE"), $"%{t}%") ||
                EF.Functions.Like(EF.Functions.Collate(b.Isbn, "NOCASE"), $"%{t}%") ||
                EF.Functions.Like(EF.Functions.Collate(b.Genre ?? string.Empty, "NOCASE"), $"%{t}%")
            );
        }

        // filter by author text
        if (!string.IsNullOrWhiteSpace(author))
        {
            var a = author.Trim();
            queryable = queryable.Where(b =>
                EF.Functions.Like(EF.Functions.Collate(b.Author ?? string.Empty, "NOCASE"), $"%{a}%"));
        }

        // filter by genre
        if (!string.IsNullOrWhiteSpace(genre))
        {
            var g = genre.Trim();
            queryable = queryable.Where(b =>
                EF.Functions.Like(EF.Functions.Collate(b.Genre ?? string.Empty, "NOCASE"), $"%{g}%"));
        }

        // only available copies
        if (availableOnly)
            queryable = queryable.Where(b => b.AvailableCopies > 0);

        var total = await queryable.CountAsync();

        // Important: use correlated subquery on Reviews for reliable SQL translation
        var items = await queryable
            .OrderBy(b => b.Title)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(b => new BookListItemDto(
                b.Id,
                b.Isbn,
                b.Title,
                b.Author,
                b.Genre,
                b.PublishedYear,
                b.Description,
                b.CoverUrl,
                b.TotalCopies,
                b.AvailableCopies,
                Math.Round(
                    _db.Reviews.Where(r => r.BookId == b.Id)
                               .Average(r => (double?)r.Rating) ?? 0.0,
                    2
                )
            ))
            .ToListAsync();

        return Ok(new { total, items, page, pageSize });
    }

    // GET /api/books/{id}/details
    [HttpGet("{id:guid}/details")]
    public async Task<IActionResult> Details(Guid id)
    {
        var dto = await _db.Books.AsNoTracking()
            .Where(x => x.Id == id)
            .Select(x => new BookDetailDto(
                x.Id,
                x.Isbn,
                x.Title,
                x.Author,
                x.Genre,
                x.PublishedYear,
                x.Description,
                x.CoverUrl,
                x.TotalCopies,
                x.AvailableCopies,
                Math.Round(
                    _db.Reviews.Where(r => r.BookId == x.Id)
                               .Average(r => (double?)r.Rating) ?? 0.0,
                    2
                ),
                _db.Reviews.Count(r => r.BookId == x.Id)
            ))
            .SingleOrDefaultAsync();

        return dto is null ? NotFound() : Ok(dto);
    }

    // GET /api/books/{id}
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var book = await _db.Books.AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == id);
        return book is null ? NotFound() : Ok(book);
    }

    // POST /api/books  (Admin)
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create(BookCreateUpdateDto dto)
    {
        // resolve author (require existing author or selected id)
        Author? authorEntity = null;
        if (dto.AuthorId != null && dto.AuthorId != Guid.Empty)
        {
            authorEntity = await _db.Authors.FindAsync(dto.AuthorId.Value);
            if (authorEntity is null) return BadRequest("Author not found.");
        }
        else if (!string.IsNullOrWhiteSpace(dto.Author))
        {
            var norm = Norm(dto.Author);
            authorEntity = await _db.Authors.FirstOrDefaultAsync(a => a.NameNormalized == norm);
            if (authorEntity is null) return BadRequest("AuthorId required (or create/select an author first).");
        }
        else return BadRequest("AuthorId is required.");

        var entity = new Book
        {
            Isbn = dto.Isbn,
            Title = dto.Title,
            AuthorId = authorEntity.Id,
            Author = authorEntity.Name, // keep denormalized text
            Genre = dto.Genre,
            PublishedYear = dto.PublishedYear.GetValueOrDefault(),
            Description = dto.Description,
            CoverUrl = dto.CoverUrl,
            TotalCopies = dto.TotalCopies,
            AvailableCopies = Math.Clamp(
                dto.AvailableCopies == 0 ? dto.TotalCopies : dto.AvailableCopies,
                0, dto.TotalCopies)
        };

        _db.Books.Add(entity);
        await _db.SaveChangesAsync();

        // notify followers of author
        var followerIds = await _db.AuthorFollows
            .Where(f => f.AuthorId == authorEntity.Id)
            .Select(f => f.UserId)
            .ToListAsync();

        if (followerIds.Count > 0)
        {
            var payload = System.Text.Json.JsonSerializer.Serialize(new
            {
                bookId = entity.Id,
                author = authorEntity.Name,
                title = entity.Title
            });

            var notifs = followerIds.Select(uid => new Notification
            {
                UserId = uid,
                Kind = "author_new_book",
                Title = $"New book by {authorEntity.Name}",
                Body = entity.Title,
                AuthorId = authorEntity.Id,
                BookId = entity.Id,
                DataJson = payload
            });

            _db.Notifications.AddRange(notifs);
            await _db.SaveChangesAsync();
        }

        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, entity);
    }

    // PUT /api/books/{id}  (Admin)
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, BookCreateUpdateDto dto)
    {
        var b = await _db.Books.FindAsync(id);
        if (b is null) return NotFound();

        Author? authorEntity = null;
        if (dto.AuthorId != null && dto.AuthorId != Guid.Empty)
        {
            authorEntity = await _db.Authors.FindAsync(dto.AuthorId.Value);
            if (authorEntity is null) return BadRequest("Author not found.");
        }
        else if (!string.IsNullOrWhiteSpace(dto.Author))
        {
            var norm = Norm(dto.Author);
            authorEntity = await _db.Authors.FirstOrDefaultAsync(a => a.NameNormalized == norm);
        }

        b.Isbn = dto.Isbn;
        b.Title = dto.Title;

        if (authorEntity != null)
        {
            b.AuthorId = authorEntity.Id;
            b.Author = authorEntity.Name;
        }

        b.Genre = dto.Genre;
        b.PublishedYear = dto.PublishedYear.GetValueOrDefault(b.PublishedYear);
        b.Description = dto.Description;
        b.CoverUrl = dto.CoverUrl;
        b.TotalCopies = dto.TotalCopies;
        b.AvailableCopies = Math.Clamp(dto.AvailableCopies, 0, b.TotalCopies);
        b.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/books/{id}  (Admin)
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var b = await _db.Books.FindAsync(id);
        if (b is null) return NotFound();
        _db.Books.Remove(b);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
