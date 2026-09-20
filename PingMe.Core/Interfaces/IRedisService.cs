namespace PingMe.Core.Interfaces;

public interface IRedisService
{
    Task SetAsync<T>(string key, T value, TimeSpan expiry);
    Task<T?> GetAsync<T>(string key);
    Task DeleteAsync(string key);
    Task<bool> ExistsAsync(string key);
    Task<TimeSpan?> GetTtlAsync(string key);
    Task<long> IncrementAsync(string key, TimeSpan expiry);
}
