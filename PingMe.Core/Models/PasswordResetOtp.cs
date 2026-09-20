namespace PingMe.Core.Models;

public class PasswordResetOtp
{
    public string UserId { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string OtpHash { get; set; } = string.Empty;

    public int FailedAttempts { get; set; }

    public DateTime CreatedAt { get; set; }
}
