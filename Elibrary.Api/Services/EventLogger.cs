using Elibrary.Api.Data;
using Elibrary.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Elibrary.Api.Services;

public class EventLogger
{
    private readonly AppDb _db;
    public EventLogger(AppDb db) => _db = db;

    public async Task Log(Guid userId, Guid bookId, string kind, double weight, CancellationToken ct = default)
    {
        _db.UserEvents.Add(new UserEvent
        {
            UserId = userId,
            BookId = bookId,
            Kind = kind,
            Weight = weight,
            At = DateTime.UtcNow
        });
        // keep it non-blocking/forgiving; failures here shouldn’t break main action
        try { await _db.SaveChangesAsync(ct); } catch { /* swallow */ }
    }
}
