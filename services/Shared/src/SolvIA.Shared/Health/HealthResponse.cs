namespace SolvIA.Shared.Health;

public sealed record HealthResponse(string Service, string Version, string Status, IReadOnlyList<HealthCheckEntry> Checks);

public sealed record HealthCheckEntry(string Name, string Status, string? Description);
