using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace SolvIA.Shared.Events;

public sealed class InMemoryEventPublisher : IEventPublisher
{
    private readonly ConcurrentQueue<string> _published = new();

    public IReadOnlyList<EventEnvelope<JsonElement>> Published => [.. _published.Select(EventEnvelope.Read)];

    public Task PublishAsync<TData>(EventEnvelope<TData> envelope, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(envelope);
        cancellationToken.ThrowIfCancellationRequested();
        _published.Enqueue(EventEnvelope.Serialize(envelope));
        return Task.CompletedTask;
    }
}

public static class InMemoryEventPublisherExtensions
{
    public static IServiceCollection AddInMemoryEventPublisher(this IServiceCollection services)
    {
        services.TryAddSingleton<InMemoryEventPublisher>();
        services.TryAddSingleton<IEventPublisher>(provider => provider.GetRequiredService<InMemoryEventPublisher>());
        return services;
    }
}
