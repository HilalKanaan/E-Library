using System.ComponentModel.DataAnnotations;

namespace Elibrary.Api.Models;

public class UserEvent
{
    [Key] public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public Guid BookId { get; set; }

    // "favorite","borrow","review" (we’ll add "view" later if we want)
    [MaxLength(32)]
    public string Kind { get; set; } = "";

    // Rough strength; we’ll keep simple defaults:
    // favorite=1.0, borrow=1.5, review=2.0*(rating/5)
    public double Weight { get; set; }

    public DateTime At { get; set; } = DateTime.UtcNow;
}
