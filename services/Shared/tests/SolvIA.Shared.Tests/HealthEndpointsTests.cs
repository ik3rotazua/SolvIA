using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using SolvIA.Shared.Health;

namespace SolvIA.Shared.Tests;

public sealed class HealthEndpointsTests
{
    private static readonly Uri HealthUri = new(HealthEndpoints.Route, UriKind.Relative);

    private static CancellationToken CancellationToken => TestContext.Current.CancellationToken;

    [Fact]
    public void Route_is_health() => Assert.Equal("/health", HealthEndpoints.Route);

    [Fact]
    public async Task Returns_200_with_the_service_name()
    {
        await using var app = await TestApp.StartAsync();

        var response = await app.Client.GetAsync(HealthUri, CancellationToken);
        var body = await response.Content.ReadFromJsonAsync<HealthResponse>(CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(body);
        Assert.Equal(TestApp.ServiceName, body.Service);
        Assert.Equal(HealthEndpoints.Ok, body.Status);
        Assert.Empty(body.Checks);
        Assert.False(string.IsNullOrWhiteSpace(body.Version));
    }

    [Fact]
    public async Task Serializes_as_camel_case()
    {
        await using var app = await TestApp.StartAsync();

        var body = await app.Client.GetFromJsonAsync<JsonElement>(HealthUri, CancellationToken);

        Assert.Equal(TestApp.ServiceName, body.GetProperty("service").GetString());
        Assert.Equal("ok", body.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Returns_503_when_a_registered_check_fails()
    {
        await using var app = await TestApp.StartAsync(configure: builder => builder.Services.AddHealthChecks()
            .AddCheck("memory", () => HealthCheckResult.Healthy())
            .AddCheck("database", () => HealthCheckResult.Unhealthy("No responde.")));

        var response = await app.Client.GetAsync(HealthUri, CancellationToken);
        var body = await response.Content.ReadFromJsonAsync<HealthResponse>(CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.NotNull(body);
        Assert.Equal(HealthEndpoints.Down, body.Status);
        Assert.Contains(new HealthCheckEntry("memory", HealthEndpoints.Ok, null), body.Checks);
        Assert.Contains(new HealthCheckEntry("database", HealthEndpoints.Down, "No responde."), body.Checks);
    }
}
