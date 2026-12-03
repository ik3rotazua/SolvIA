namespace SolvIA.Shared.Events;

public interface IEventPublisher
{
    Task PublishAsync<TData>(EventEnvelope<TData> envelope, CancellationToken cancellationToken = default);
}
