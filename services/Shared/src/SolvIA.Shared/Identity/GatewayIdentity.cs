namespace SolvIA.Shared.Identity;

public sealed record GatewayIdentity(Role Role, string UserId, string? Name = null, string? CustomerId = null, string? Team = null);
