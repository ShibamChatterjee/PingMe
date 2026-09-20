using System.Text.Json;
using PingMe.Core.Interfaces;
using StackExchange.Redis;

namespace PingMe.Infrastructure.Services;

public class RedisService : IRedisService
{
    private readonly IDatabase _db;

    public RedisService(IConnectionMultiplexer redis)
    {
        _db = redis.GetDatabase();
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan expiry)
    {
        var json = JsonSerializer.Serialize(value);
        await _db.StringSetAsync(key, json, expiry);
    }

    public async Task<T?> GetAsync<T>(string key)
    {
        var value = await _db.StringGetAsync(key);
        if (!value.HasValue || value.IsNullOrEmpty)
        {
            return default;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(value.ToString()!);
        }
        catch
        {
            return default;
        }
    }

    public async Task DeleteAsync(string key)
    {
        await _db.KeyDeleteAsync(key);
    }

    public async Task<bool> ExistsAsync(string key)
    {
        return await _db.KeyExistsAsync(key);
    }

    public async Task<TimeSpan?> GetTtlAsync(string key)
    {
        return await _db.KeyTimeToLiveAsync(key);
    }

    public async Task<long> IncrementAsync(string key, TimeSpan expiry)
    {
        var count = await _db.StringIncrementAsync(key);
        if (count == 1)
        {
            await _db.KeyExpireAsync(key, expiry);
        }
        return count;
    }
}
