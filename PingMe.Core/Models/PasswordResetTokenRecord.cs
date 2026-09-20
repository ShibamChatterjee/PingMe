namespace PingMe.Core.Models;

public class PasswordResetTokenRecord
{
    public string UserId { get; set; } = string.Empty;

    public string TokenHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
}
