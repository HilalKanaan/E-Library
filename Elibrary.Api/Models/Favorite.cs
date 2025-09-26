using System;

namespace Elibrary.Api.Models
{
    public class Favorite
    {
        public Guid UserId { get; set; }
        public User User { get; set; } = default!;   // <-- use your existing User model

        public Guid BookId { get; set; }
        public Book Book { get; set; } = default!;   // <-- your existing Book model

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
