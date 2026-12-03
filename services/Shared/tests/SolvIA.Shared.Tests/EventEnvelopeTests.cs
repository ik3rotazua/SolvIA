using System.Diagnostics;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using SolvIA.Shared.Events;
using SolvIA.Shared.Identity;

namespace SolvIA.Shared.Tests;

public sealed class EventEnvelopeTests
{
    private sealed record CaseEscalated(string TargetTeam, int Level, bool IsReturn, Role? RequestedBy = null);

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    [Fact]
    public void Create_fills_the_envelope()
    {
        var now = new DateTimeOffset(2026, 12, 3, 10, 30, 0, TimeSpan.Zero);
        var actor = EventActor.From(new GatewayIdentity(Role.Technician, "tec-3", "Ane"));

        var envelope = EventEnvelope.Create("CaseEscalated", "Cases", new CaseEscalated("networks", 2, false), "C-1042", actor, timeProvider: new FixedTimeProvider(now));

        Assert.NotEqual(Guid.Empty, envelope.Id);
        Assert.Equal("CaseEscalated", envelope.Type);
        Assert.Equal(1, envelope.Version);
        Assert.Equal(now, envelope.OccurredAt);
        Assert.Equal("Cases", envelope.Source);
        Assert.Equal("C-1042", envelope.CaseId);
        Assert.Equal(new EventActor("technician", "tec-3", "Ane"), envelope.Actor);
        Assert.Equal("networks", envelope.Data.TargetTeam);
    }

    [Fact]
    public void Two_events_never_share_an_id()
    {
        var first = EventEnvelope.Create("CaseCreated", "Cases", new { });
        var second = EventEnvelope.Create("CaseCreated", "Cases", new { });

        Assert.NotEqual(first.Id, second.Id);
    }

    [Fact]
    public void Envelope_carries_the_current_trace()
    {
        using var activity = new Activity("test").SetIdFormat(ActivityIdFormat.W3C).Start();

        var envelope = EventEnvelope.Create("CaseCreated", "Cases", new { });

        Assert.Equal(activity.Id, envelope.TraceParent);
    }

    [Theory]
    [InlineData("", "Cases")]
    [InlineData("CaseCreated", " ")]
    public void Create_rejects_a_missing_type_or_source(string type, string source) =>
        Assert.Throws<ArgumentException>(() => EventEnvelope.Create(type, source, new { }));

    [Fact]
    public void Serializes_as_camel_case_with_enums_as_text_and_without_nulls()
    {
        var envelope = EventEnvelope.Create("CaseEscalated", "Cases", new CaseEscalated("cau", 1, true, Role.Technician), "C-7");

        var json = JsonDocument.Parse(EventEnvelope.Serialize(envelope)).RootElement;

        Assert.Equal("CaseEscalated", json.GetProperty("type").GetString());
        Assert.Equal("C-7", json.GetProperty("caseId").GetString());
        Assert.Equal(envelope.OccurredAt, json.GetProperty("occurredAt").GetDateTimeOffset());
        Assert.True(json.GetProperty("data").GetProperty("isReturn").GetBoolean());
        Assert.Equal("technician", json.GetProperty("data").GetProperty("requestedBy").GetString());
        Assert.False(json.TryGetProperty("actor", out _));
        Assert.False(json.TryGetProperty("traceParent", out _));
    }

    [Fact]
    public void Deserialize_returns_what_was_serialized()
    {
        var envelope = EventEnvelope.Create("CaseEscalated", "Cases", new CaseEscalated("networks", 2, false), "C-7", EventActor.System("Cases"));

        var roundTripped = EventEnvelope.Deserialize<CaseEscalated>(EventEnvelope.Serialize(envelope));

        Assert.Equal(envelope, roundTripped);
    }

    [Fact]
    public void Read_returns_the_envelope_without_knowing_the_data_type()
    {
        var json = EventEnvelope.Serialize(EventEnvelope.Create("CaseEscalated", "Cases", new CaseEscalated("networks", 2, false), "C-7"));

        var envelope = EventEnvelope.Read(json);

        Assert.Equal("CaseEscalated", envelope.Type);
        Assert.Equal("C-7", envelope.CaseId);
        Assert.Equal(2, envelope.Data.GetProperty("level").GetInt32());
    }

    [Fact]
    public async Task In_memory_publisher_keeps_events_in_order()
    {
        await using var services = new ServiceCollection().AddInMemoryEventPublisher().BuildServiceProvider();
        var publisher = services.GetRequiredService<IEventPublisher>();

        await publisher.PublishAsync(EventEnvelope.Create("CaseCreated", "Cases", new { }, "C-1"), TestContext.Current.CancellationToken);
        await publisher.PublishAsync(EventEnvelope.Create("CaseTaken", "Cases", new { }, "C-1"), TestContext.Current.CancellationToken);

        var inMemory = services.GetRequiredService<InMemoryEventPublisher>();
        Assert.Same(publisher, inMemory);
        Assert.Equal(["CaseCreated", "CaseTaken"], inMemory.Published.Select(envelope => envelope.Type));
    }
}
