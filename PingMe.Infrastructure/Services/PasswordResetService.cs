using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PingMe.Core.Interfaces;
using PingMe.Core.Models;

namespace PingMe.Infrastructure.Services;

public class PasswordResetService : IPasswordResetService
{
    private readonly IUserRepository _userRepo;
    private readonly IRedisService _redis;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _config;
    private readonly ILogger<PasswordResetService> _logger;

    public PasswordResetService(
        IUserRepository userRepo,
        IRedisService redis,
        IEmailService emailService,
        IConfiguration config,
        ILogger<PasswordResetService> logger)
    {
        _userRepo = userRepo;
        _redis = redis;
        _emailService = emailService;
        _config = config;
        _logger = logger;
    }

    private static string OtpKey(string userId) => $"password-reset:otp:{userId}";
    private static string TokenKey(string userId) => $"password-reset:token:{userId}";
    private static string TokenLookupKey(string tokenHash) => $"password-reset:token-lookup:{tokenHash}";
    private static string ResendKey(string userId) => $"password-reset:resend:{userId}";
    private static string RequestsKey(string userId) => $"password-reset:requests:{userId}";

    public async Task ForgotPasswordAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var user = await _userRepo.GetByEmailAsync(normalizedEmail);
        if (user == null)
        {
            _logger.LogInformation("Password reset requested for non-existent email: {Email}", normalizedEmail);
            return; // Generic response to prevent account enumeration
        }

        // Check hourly rate limit (max 5 requests per hour)
        var requestCount = await _redis.IncrementAsync(RequestsKey(user.Id), TimeSpan.FromHours(1));
        if (requestCount > 5)
        {
            _logger.LogWarning("Password reset hourly request limit exceeded for user {UserId}", user.Id);
            return; // Generic response
        }

        // Check resend cooldown
        if (await _redis.ExistsAsync(ResendKey(user.Id)))
        {
            _logger.LogInformation("Password reset requested within cooldown for user {UserId}", user.Id);
            return; // Generic response
        }

        await GenerateAndSendOtpAsync(user, normalizedEmail, cancellationToken);
    }

    public async Task ResendOtpAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var user = await _userRepo.GetByEmailAsync(normalizedEmail);
        if (user == null)
        {
            _logger.LogInformation("Resend OTP requested for non-existent email: {Email}", normalizedEmail);
            return; // Generic response
        }

        // Check hourly rate limit
        var requestCount = await _redis.IncrementAsync(RequestsKey(user.Id), TimeSpan.FromHours(1));
        if (requestCount > 5)
        {
            throw new InvalidOperationException("Too many verification code requests. Please try again in an hour.");
        }

        // Enforce 60-second cooldown
        if (await _redis.ExistsAsync(ResendKey(user.Id)))
        {
            var ttl = await _redis.GetTtlAsync(ResendKey(user.Id));
            var seconds = (int)Math.Ceiling(ttl?.TotalSeconds ?? 60);
            if (seconds > 0)
            {
                throw new InvalidOperationException($"Please wait {seconds} seconds before requesting a new verification code.");
            }
        }

        await GenerateAndSendOtpAsync(user, normalizedEmail, cancellationToken);
    }

    private async Task GenerateAndSendOtpAsync(User user, string normalizedEmail, CancellationToken cancellationToken)
    {
        // Generate cryptographically secure 6-digit OTP
        int otpNumber = RandomNumberGenerator.GetInt32(100000, 1000000);
        string otp = otpNumber.ToString();

        // Hash OTP with SHA-256
        string otpHash = HashOtp(otp);

        int expiryMinutes = _config.GetValue<int>("PasswordReset:OtpExpiryMinutes", 10);
        var otpData = new PasswordResetOtp
        {
            UserId = user.Id,
            Email = normalizedEmail,
            OtpHash = otpHash,
            FailedAttempts = 0,
            CreatedAt = DateTime.UtcNow
        };

        // Store OTP in Redis with TTL
        await _redis.SetAsync(OtpKey(user.Id), otpData, TimeSpan.FromMinutes(expiryMinutes));

        // Set resend cooldown in Redis (60 seconds)
        int cooldownSeconds = _config.GetValue<int>("PasswordReset:ResendCooldownSeconds", 60);
        await _redis.SetAsync(ResendKey(user.Id), "1", TimeSpan.FromSeconds(cooldownSeconds));

        // Invalidate any existing reset tokens for this user
        var existingToken = await _redis.GetAsync<PasswordResetTokenRecord>(TokenKey(user.Id));
        if (existingToken != null)
        {
            await _redis.DeleteAsync(TokenLookupKey(existingToken.TokenHash));
            await _redis.DeleteAsync(TokenKey(user.Id));
        }

        // Send OTP email
        var htmlBody = EmailTemplateBuilder.BuildPasswordResetOtpEmail(otp, expiryMinutes, user.Username);
        await _emailService.SendAsync(normalizedEmail, "Password Reset Verification Code", htmlBody, cancellationToken);
    }

    public async Task<string> VerifyOtpAsync(string email, string otp, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var cleanOtp = otp.Trim();

        var user = await _userRepo.GetByEmailAsync(normalizedEmail);
        if (user == null)
        {
            throw new InvalidOperationException("The verification code is invalid or has expired.");
        }

        var key = OtpKey(user.Id);
        var otpData = await _redis.GetAsync<PasswordResetOtp>(key);
        if (otpData == null)
        {
            throw new InvalidOperationException("The verification code is invalid or has expired.");
        }

        int maxAttempts = _config.GetValue<int>("PasswordReset:MaxOtpAttempts", 5);

        if (otpData.FailedAttempts >= maxAttempts)
        {
            await _redis.DeleteAsync(key);
            throw new InvalidOperationException("The verification code has been invalidated due to too many failed attempts. Please request a new code.");
        }

        // Constant-time comparison
        var inputHash = HashOtp(cleanOtp);
        bool isValid = CryptographicOperations.FixedTimeEquals(
            Convert.FromHexString(inputHash),
            Convert.FromHexString(otpData.OtpHash));

        if (!isValid)
        {
            otpData.FailedAttempts++;
            if (otpData.FailedAttempts >= maxAttempts)
            {
                await _redis.DeleteAsync(key);
                throw new InvalidOperationException("The verification code has been invalidated due to too many failed attempts. Please request a new code.");
            }

            // Preserve remaining TTL so user cannot indefinitely extend OTP lifetime
            var remainingTtl = await _redis.GetTtlAsync(key);
            if (remainingTtl.HasValue && remainingTtl.Value > TimeSpan.Zero)
            {
                await _redis.SetAsync(key, otpData, remainingTtl.Value);
            }
            else
            {
                await _redis.DeleteAsync(key);
            }

            int attemptsRemaining = maxAttempts - otpData.FailedAttempts;
            throw new InvalidOperationException($"Invalid verification code. {attemptsRemaining} attempt(s) remaining.");
        }

        // OTP is valid -> delete OTP key from Redis immediately
        await _redis.DeleteAsync(key);

        // Generate 32-byte cryptographically secure reset token
        byte[] tokenBytes = RandomNumberGenerator.GetBytes(32);
        string resetToken = Convert.ToBase64String(tokenBytes);
        string tokenHash = ComputeSha256(resetToken);

        int tokenExpiryMinutes = _config.GetValue<int>("PasswordReset:ResetTokenExpiryMinutes", 10);
        var tokenExpiry = TimeSpan.FromMinutes(tokenExpiryMinutes);

        var tokenRecord = new PasswordResetTokenRecord
        {
            UserId = user.Id,
            TokenHash = tokenHash,
            CreatedAt = DateTime.UtcNow
        };

        // Store token record and lookup key in Redis
        await _redis.SetAsync(TokenKey(user.Id), tokenRecord, tokenExpiry);
        await _redis.SetAsync(TokenLookupKey(tokenHash), user.Id, tokenExpiry);

        return resetToken;
    }

    public async Task ResetPasswordAsync(string resetToken, string newPassword, CancellationToken cancellationToken = default)
    {
        ValidatePasswordStrength(newPassword);

        string tokenHash = ComputeSha256(resetToken.Trim());
        var userId = await _redis.GetAsync<string>(TokenLookupKey(tokenHash));
        if (string.IsNullOrEmpty(userId))
        {
            throw new InvalidOperationException("Invalid or expired password reset token. Please restart the reset process.");
        }

        var tokenRecord = await _redis.GetAsync<PasswordResetTokenRecord>(TokenKey(userId));
        if (tokenRecord == null || !string.Equals(tokenRecord.TokenHash, tokenHash, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid or expired password reset token. Please restart the reset process.");
        }

        var user = await _userRepo.GetByIdAsync(userId);
        if (user == null)
        {
            throw new InvalidOperationException("Account could not be found.");
        }

        // Hash new password using BCrypt
        string newPasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
        await _userRepo.UpdateFieldAsync(user.Id, u => u.PasswordHash, newPasswordHash);

        if (user.AuthProvider != "local")
        {
            await _userRepo.UpdateFieldAsync(user.Id, u => u.AuthProvider, "local");
        }

        // Delete Redis tokens and remaining OTP keys
        await _redis.DeleteAsync(TokenLookupKey(tokenHash));
        await _redis.DeleteAsync(TokenKey(user.Id));
        await _redis.DeleteAsync(OtpKey(user.Id));

        _logger.LogInformation("Password successfully reset using Redis OTP flow for user ID {UserId}", user.Id);
    }

    private static string HashOtp(string otp)
    {
        var bytes = Encoding.UTF8.GetBytes(otp);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash);
    }

    private static string ComputeSha256(string input)
    {
        var bytes = Encoding.UTF8.GetBytes(input);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash);
    }

    private static void ValidatePasswordStrength(string password)
    {
        if (password.Length < 8)
        {
            throw new InvalidOperationException("Password must be at least 8 characters long.");
        }

        if (!Regex.IsMatch(password, @"[A-Z]"))
        {
            throw new InvalidOperationException("Password must contain at least one uppercase letter.");
        }

        if (!Regex.IsMatch(password, @"[a-z]"))
        {
            throw new InvalidOperationException("Password must contain at least one lowercase letter.");
        }

        if (!Regex.IsMatch(password, @"[0-9]"))
        {
            throw new InvalidOperationException("Password must contain at least one number.");
        }

        if (!Regex.IsMatch(password, @"[!@#$%^&*(),.?"":{}|<>\-_=+]"))
        {
            throw new InvalidOperationException("Password must contain at least one special character.");
        }
    }
}
