namespace PingMe.Core.Interfaces;

public interface IPasswordResetService
{
    Task ForgotPasswordAsync(
        string email,
        CancellationToken cancellationToken = default);

    Task<string> VerifyOtpAsync(
        string email,
        string otp,
        CancellationToken cancellationToken = default);

    Task ResetPasswordAsync(
        string resetToken,
        string newPassword,
        CancellationToken cancellationToken = default);

    Task ResendOtpAsync(
        string email,
        CancellationToken cancellationToken = default);
}
