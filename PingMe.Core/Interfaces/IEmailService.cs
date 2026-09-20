namespace PingMe.Core.Interfaces;

public interface IEmailService
{
    Task SendAsync(
        string to,
        string subject,
        string htmlBody,
        CancellationToken cancellationToken = default);

    Task<bool> SendEmailAsync(string toEmail, string subject, string htmlContent);
    Task<bool> SendPasswordResetEmailAsync(string toEmail, string username, string resetCode, string resetLink);
    Task<bool> SendOrganizationInviteEmailAsync(string toEmail, string organizationName, string invitedByUsername, string inviteUrl, string role);
}
