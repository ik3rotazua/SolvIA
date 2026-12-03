using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using SolvIA.Shared.Errors;

namespace SolvIA.Shared.Identity;

public static class GatewayIdentityReader
{
    public static GatewayIdentity? Read(IHeaderDictionary headers)
    {
        ArgumentNullException.ThrowIfNull(headers);

        var userId = GetValue(headers, GatewayIdentityHeaders.UserId);
        if (userId is null || ParseRole(GetValue(headers, GatewayIdentityHeaders.Role)) is not { } role)
        {
            return null;
        }

        return new GatewayIdentity(
            role,
            userId,
            Decode(GetValue(headers, GatewayIdentityHeaders.Name)),
            role == Role.Customer ? GetValue(headers, GatewayIdentityHeaders.CustomerId) : null,
            role == Role.Technician ? GetValue(headers, GatewayIdentityHeaders.Team) : null);
    }

    public static GatewayIdentity? GetGatewayIdentity(this HttpContext httpContext)
    {
        ArgumentNullException.ThrowIfNull(httpContext);
        return Read(httpContext.Request.Headers);
    }

    public static GatewayIdentity GetRequiredGatewayIdentity(this HttpContext httpContext) =>
        httpContext.GetGatewayIdentity() ?? throw ApiException.Unauthenticated();

    public static TBuilder RequireIdentity<TBuilder>(this TBuilder builder)
        where TBuilder : IEndpointConventionBuilder =>
        builder.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.GetRequiredGatewayIdentity();
            return await next(context);
        });

    public static TBuilder RequireRole<TBuilder>(this TBuilder builder, Role role)
        where TBuilder : IEndpointConventionBuilder =>
        builder.AddEndpointFilter(async (context, next) =>
        {
            if (context.HttpContext.GetRequiredGatewayIdentity().Role != role)
            {
                throw ApiException.Forbidden(role == Role.Technician ? "Solo para técnicos." : "Solo para clientes.");
            }

            return await next(context);
        });

    private static Role? ParseRole(string? value) => value?.ToUpperInvariant() switch
    {
        "CUSTOMER" => Role.Customer,
        "TECHNICIAN" => Role.Technician,
        _ => null,
    };

    private static string? GetValue(IHeaderDictionary headers, string name)
    {
        var value = headers[name].ToString().Trim();
        return value.Length == 0 ? null : value;
    }

    private static string? Decode(string? value) => value is null ? null : Uri.UnescapeDataString(value);
}
