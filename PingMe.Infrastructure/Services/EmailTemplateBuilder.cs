using System.Net;

namespace PingMe.Infrastructure.Services;

public static class EmailTemplateBuilder
{
    public static string BuildPasswordResetOtpEmail(string otpCode, int expiryMinutes = 10, string? username = null)
    {
        var safeOtp = WebUtility.HtmlEncode(otpCode.Trim());
        var greeting = !string.IsNullOrWhiteSpace(username) 
            ? $"Hello <strong>{WebUtility.HtmlEncode(username)}</strong>,"
            : "Hello,";

        return $@"
<!DOCTYPE html>
<html lang=""en"">
<head>
  <meta charset=""UTF-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <title>Password Reset Verification Code</title>
</head>
<body style=""margin: 0; padding: 0; background-color: #0B0F19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #E2E8F0;"">
  <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""background-color: #0B0F19; padding: 40px 16px;"">
    <tr>
      <td align=""center"">
        <!-- Container Card -->
        <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""max-width: 520px; background-color: #111827; border: 1px solid #1F2937; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4);"">
          
          <!-- Brand Header -->
          <tr>
            <td style=""padding: 36px 36px 20px 36px; text-align: left; border-bottom: 1px solid #1F2937;"">
              <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"">
                <tr>
                  <td style=""background-color: #2563EB; width: 36px; height: 36px; border-radius: 10px; text-align: center; vertical-align: middle;"">
                    <span style=""color: #FFFFFF; font-weight: 900; font-size: 20px; line-height: 36px; display: inline-block;"">P</span>
                  </td>
                  <td style=""padding-left: 12px;"">
                    <span style=""color: #FFFFFF; font-size: 20px; font-weight: 800; letter-spacing: -0.02em;"">PingMe</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content Area -->
          <tr>
            <td style=""padding: 32px 36px;"">
              <h1 style=""margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.01em;"">Password Reset Verification</h1>
              <p style=""margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #94A3B8;"">
                {greeting}
              </p>
              <p style=""margin: 0 0 28px 0; font-size: 15px; line-height: 1.6; color: #94A3B8;"">
                We received a request to reset the password for your PingMe account. Use the 6-digit verification code below to complete your password reset:
              </p>

              <!-- OTP Code Display Card -->
              <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""margin: 0 0 28px 0;"">
                <tr>
                  <td align=""center"" style=""background-color: #0F172A; border: 1.5px dashed #3B82F6; border-radius: 12px; padding: 24px;"">
                    <div style=""font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #60A5FA; text-align: center;"">
                      {safeOtp}
                    </div>
                    <div style=""margin-top: 10px; font-size: 13px; font-weight: 500; color: #64748B;"">
                      Expires in {expiryMinutes} minutes &bull; Single-use code
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table role=""presentation"" border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""background-color: rgba(239, 68, 68, 0.08); border-left: 3px solid #EF4444; border-radius: 6px; padding: 12px 16px; margin: 0 0 24px 0;"">
                <tr>
                  <td style=""font-size: 13px; line-height: 1.5; color: #FCA5A5;"">
                    <strong>Security Warning:</strong> If you did not request a password reset, you can safely ignore this email. Never share this verification code with anyone.
                  </td>
                </tr>
              </table>

              <p style=""margin: 0; font-size: 13px; line-height: 1.5; color: #64748B;"">
                For security reasons, this verification code will become invalid after {expiryMinutes} minutes or after 5 consecutive incorrect attempts.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style=""padding: 24px 36px; background-color: #0B0F19; border-top: 1px solid #1F2937; text-align: center;"">
              <p style=""margin: 0; font-size: 12px; color: #475569;"">
                &copy; {DateTime.UtcNow.Year} PingMe Inc. Encrypted modern workspace collaboration.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>";
    }
}
