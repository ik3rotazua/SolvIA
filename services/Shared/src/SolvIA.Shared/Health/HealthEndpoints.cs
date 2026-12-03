using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace SolvIA.Shared.Health;

public static class HealthEndpoints
{
    public const string Route = "/health";

    public const string Ok = "ok";
    public const string Degraded = "degraded";
    public const string Down = "down";

    public static IEndpointConventionBuilder MapHealth(this IEndpointRouteBuilder endpoints) =>
        endpoints.MapHealthChecks(Route, new HealthCheckOptions { ResponseWriter = WriteAsync });

    private static Task WriteAsync(HttpContext httpContext, HealthReport report)
    {
        var service = httpContext.RequestServices.GetRequiredService<ServiceInfo>();
        var checks = report.Entries
            .Select(entry => new HealthCheckEntry(entry.Key, ToText(entry.Value.Status), entry.Value.Description))
            .ToList();

        return httpContext.Response.WriteAsJsonAsync(
            new HealthResponse(service.Name, service.Version, ToText(report.Status), checks),
            httpContext.RequestAborted);
    }

    private static string ToText(HealthStatus status) => status switch
    {
        HealthStatus.Healthy => Ok,
        HealthStatus.Degraded => Degraded,
        _ => Down,
    };
}
