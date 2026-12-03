using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using SolvIA.Shared.Health;

namespace SolvIA.Knowledge.Tests;

public sealed class HealthTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Service_starts_and_reports_healthy()
    {
        using var client = factory.CreateClient();

        var response = await client.GetAsync(new Uri(HealthEndpoints.Route, UriKind.Relative), TestContext.Current.CancellationToken);
        var body = await response.Content.ReadFromJsonAsync<HealthResponse>(TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(body);
        Assert.Equal("Knowledge", body.Service);
        Assert.Equal(HealthEndpoints.Ok, body.Status);
    }
}
