using System.Text.Json;
using SolvIA.Shared.Identity;

namespace SolvIA.Shared.Events;

public sealed record EventActor(string Role, string Id, string? Name = null)
{
    public const string SystemRole = "system";

    public static EventActor System(string serviceName) => new(SystemRole, serviceName);

    public static EventActor From(GatewayIdentity identity)
    {
        ArgumentNullException.ThrowIfNull(identity);
        return new(JsonNamingPolicy.CamelCase.ConvertName(identity.Role.ToString()), identity.UserId, identity.Name);
    }
}
