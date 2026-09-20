using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PingMe.Core.Interfaces;

namespace PingMe.Infrastructure.Services;

public class ResendEmailService : IEmailService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<ResendEmailService> _logger;

    public ResendEmailService(
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        ILogger<ResendEmailService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    public async Task SendAsync(
        string to,
        string subject,
        string htmlBody,
        CancellationToken cancellationToken = default)
    {
        var apiKey = _config["Resend:ApiKey"]?.Trim();
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            _logger.LogWarning("Resend API key is not configured. Email to {ToEmail} skipped.", to);
            return;
        }

        var fromEmail = _config["Resend:FromEmail"]?.Trim() ?? _config["Email:FromEmail"]?.Trim();
        if (string.IsNullOrWhiteSpace(fromEmail))
        {
            fromEmail = "PingMe <onboarding@resend.dev>";
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            var payload = new
            {
                from = fromEmail,
                to = new[] { to.Trim() },
                subject = subject,
                html = htmlBody
            };

            var json = JsonSerializer.Serialize(payload);
            request.Content = new StringContent(json, Encoding.UTF8, "application/json");

            var response = await client.SendAsync(request, cancellationToken);
            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation("Email sent successfully to {ToEmail} via Resend: {Response}", to, responseBody);
            }
            else
            {
                _logger.LogError("Resend API error ({StatusCode}) sending email to {ToEmail}: {Response}",
                    response.StatusCode, to, responseBody);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Exception thrown while sending email to {ToEmail} via Resend.", to);
        }
    }

    public async Task<bool> SendEmailAsync(string toEmail, string subject, string htmlContent)
    {
        var apiKey = _config["Resend:ApiKey"]?.Trim();
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            _logger.LogWarning("Resend API key is not configured. Email to {ToEmail} skipped.", toEmail);
            return false;
        }

        var fromEmail = _config["Resend:FromEmail"]?.Trim();
        if (string.IsNullOrWhiteSpace(fromEmail))
        {
            fromEmail = "PingMe <onboarding@resend.dev>";
        }

        try
        {
            var client = _httpClientFactory.CreateClient();
            var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            var payload = new
            {
                from = fromEmail,
                to = new[] { toEmail.Trim() },
                subject = subject,
                html = htmlContent
            };

            var json = JsonSerializer.Serialize(payload);
            request.Content = new StringContent(json, Encoding.UTF8, "application/json");

            var response = await client.SendAsync(request);
            var responseBody = await response.Content.ReadAsStringAsync();

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation("Email sent successfully to {ToEmail} via Resend: {Response}", toEmail, responseBody);
                return true;
            }
            else
            {
                _logger.LogError("Failed to send email to {ToEmail} via Resend. Status: {StatusCode}, Body: {Response}",
                    toEmail, response.StatusCode, responseBody);
                return false;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Exception occurred while sending email to {ToEmail} via Resend", toEmail);
            return false;
        }
    }

    public async Task<bool> SendPasswordResetEmailAsync(string toEmail, string username, string resetCode, string resetLink)
    {
        var subject = $"Reset your PingMe password: {resetCode}";

        var html = $@"
<!DOCTYPE html>
<html>
<head>
  <meta charset=""utf-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <title>Reset your PingMe password</title>
</head>
<body style=""margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;"">
  <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""min-height: 100vh; background-color: #f8fafc; padding: 32px 16px;"">
    <tr>
      <td align=""center"">
        <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""max-width: 520px; background-color: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05); overflow: hidden;"">
          <!-- Header -->
          <tr>
            <td style=""padding: 32px 32px 20px 32px; background-color: #0b1220; text-align: left;"">
              <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"">
                <tr>
                  <td style=""width: 36px; height: 36px; background-color: #ffffff; border-radius: 9px; text-align: center; vertical-align: middle; font-weight: 800; font-size: 18px; color: #0b1220;"">
                    P
                  </td>
                  <td style=""padding-left: 12px; font-weight: 800; font-size: 19px; color: #ffffff; letter-spacing: -0.02em;"">
                    PingMe
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style=""padding: 32px;"">
              <h1 style=""margin: 0 0 12px 0; font-size: 21px; font-weight: 800; color: #0f172a; letter-spacing: -0.02em;"">
                Reset your password
              </h1>
              <p style=""margin: 0 0 20px 0; font-size: 14.5px; line-height: 1.6; color: #475569;"">
                Hello <strong>{System.Net.WebUtility.HtmlEncode(username)}</strong>,<br>
                We received a request to reset your password for your PingMe account. Enter the verification code below on the reset screen:
              </p>
              
              <!-- OTP Box -->
              <div style=""margin: 24px 0; padding: 18px 24px; background-color: #f1f5f9; border-radius: 10px; text-align: center; border: 1px dashed #cbd5e1;"">
                <span style=""font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #0f172a;"">
                  {resetCode}
                </span>
              </div>

              {(string.IsNullOrWhiteSpace(resetLink) ? "" : $@"
              <div style=""text-align: center; margin: 24px 0;"">
                <a href=""{resetLink}"" style=""display: inline-block; background-color: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 14px;"">
                  Reset Password Directly
                </a>
              </div>
              ")}

              <p style=""margin: 20px 0 0 0; font-size: 13px; line-height: 1.55; color: #64748b;"">
                ⏱️ This code will expire in <strong>15 minutes</strong>.<br>
                If you did not request this password reset, please ignore this email or contact support if you have concerns.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style=""padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;"">
              <p style=""margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;"">
                © {DateTime.UtcNow.Year} PingMe. Zero-knowledge end-to-end encrypted messaging.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
";

        return await SendEmailAsync(toEmail, subject, html);
    }

    public async Task<bool> SendOrganizationInviteEmailAsync(
        string toEmail,
        string organizationName,
        string invitedByUsername,
        string inviteUrl,
        string role)
    {
        var subject = $"You're invited to join {organizationName} on PingMe";

        var html = $@"
<!DOCTYPE html>
<html>
<head>
  <meta charset=""utf-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <title>Workspace Invitation</title>
</head>
<body style=""margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;"">
  <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""min-height: 100vh; background-color: #f8fafc; padding: 32px 16px;"">
    <tr>
      <td align=""center"">
        <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""max-width: 520px; background-color: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05); overflow: hidden;"">
          <!-- Header -->
          <tr>
            <td style=""padding: 32px 32px 20px 32px; background-color: #0b1220; text-align: left;"">
              <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"">
                <tr>
                  <td style=""width: 36px; height: 36px; background-color: #ffffff; border-radius: 9px; text-align: center; vertical-align: middle; font-weight: 800; font-size: 18px; color: #0b1220;"">
                    P
                  </td>
                  <td style=""padding-left: 12px; font-weight: 800; font-size: 19px; color: #ffffff; letter-spacing: -0.02em;"">
                    PingMe
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style=""padding: 32px;"">
              <div style=""display: inline-block; padding: 4px 10px; background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; font-size: 11px; font-weight: 700; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 16px;"">
                Workspace Invitation
              </div>
              <h1 style=""margin: 0 0 12px 0; font-size: 21px; font-weight: 800; color: #0f172a; letter-spacing: -0.02em;"">
                Join {System.Net.WebUtility.HtmlEncode(organizationName)}
              </h1>
              <p style=""margin: 0 0 24px 0; font-size: 14.5px; line-height: 1.6; color: #475569;"">
                <strong>{System.Net.WebUtility.HtmlEncode(invitedByUsername)}</strong> has invited you to collaborate in <strong>{System.Net.WebUtility.HtmlEncode(organizationName)}</strong> on PingMe as a <strong>{role}</strong>.
              </p>

              <!-- CTA Button -->
              <div style=""text-align: center; margin: 30px 0;"">
                <a href=""{inviteUrl}"" style=""display: inline-block; background-color: #0f172a; color: #ffffff; text-decoration: none; padding: 13px 32px; border-radius: 9px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2);"">
                  Accept Invitation & Join
                </a>
              </div>

              <div style=""margin: 20px 0 0 0; padding: 14px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;"">
                <p style=""margin: 0; font-size: 12.5px; color: #64748b; line-height: 1.5;"">
                  Or paste this link into your browser:<br>
                  <a href=""{inviteUrl}"" style=""color: #2563eb; word-break: break-all;"">{inviteUrl}</a>
                </p>
              </div>

              <p style=""margin: 24px 0 0 0; font-size: 12.5px; line-height: 1.5; color: #94a3b8;"">
                This invitation link will expire in 7 days. If you were not expecting this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style=""padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;"">
              <p style=""margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;"">
                © {DateTime.UtcNow.Year} PingMe. Real-time messaging, channels & team collaboration.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
";

        return await SendEmailAsync(toEmail, subject, html);
    }
}
