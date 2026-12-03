using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SolvIA.Shared.Events;

public sealed record EventEnvelope<TData>(
    Guid Id,
    string Type,
    int Version,
    DateTimeOffset OccurredAt,
    string Source,
    string? CaseId,
    string? TraceParent,
    EventActor? Actor,
    TData Data);

public static class EventEnvelope
{
    public static JsonSerializerOptions JsonOptions { get; } = CreateJsonOptions();

    public static EventEnvelope<TData> Create<TData>(
        string type,
        string source,
        TData data,
        string? caseId = null,
        EventActor? actor = null,
        int version = 1,
        TimeProvider? timeProvider = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(type);
        ArgumentException.ThrowIfNullOrWhiteSpace(source);
        ArgumentOutOfRangeException.ThrowIfLessThan(version, 1);

        return new EventEnvelope<TData>(
            Guid.CreateVersion7(),
            type,
            version,
            (timeProvider ?? TimeProvider.System).GetUtcNow(),
            source,
            caseId,
            Activity.Current?.Id,
            actor,
            data);
    }

    public static string Serialize<TData>(EventEnvelope<TData> envelope) => JsonSerializer.Serialize(envelope, JsonOptions);

    public static EventEnvelope<TData> Deserialize<TData>(string json) =>
        JsonSerializer.Deserialize<EventEnvelope<TData>>(json, JsonOptions)
        ?? throw new JsonException("The event is empty.");

    public static EventEnvelope<JsonElement> Read(string json) => Deserialize<JsonElement>(json);

    private static JsonSerializerOptions CreateJsonOptions()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web)
        {
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        };
        options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
        options.MakeReadOnly(populateMissingResolver: true);
        return options;
    }
}
