using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using SolvIA.Shared.Errors;
using SolvIA.Shared.Identity;

namespace SolvIA.Shared.Tests;

public sealed class GatewayIdentityTests
{
    private static CancellationToken CancellationToken => TestContext.Current.CancellationToken;

    [Fact]
    public void Reads_a_customer_with_its_customer_id()
    {
        var identity = GatewayIdentityReader.Read(Headers(
            (GatewayIdentityHeaders.Role, "customer"),
            (GatewayIdentityHeaders.UserId, "con-1"),
            (GatewayIdentityHeaders.Name, "Bego%C3%B1a%20Mu%C3%B1oz"),
            (GatewayIdentityHeaders.CustomerId, "cus-9"),
            (GatewayIdentityHeaders.Team, "cau")));

        Assert.Equal(new GatewayIdentity(Role.Customer, "con-1", "Begoña Muñoz", CustomerId: "cus-9"), identity);
    }

    [Fact]
    public void Reads_a_technician_with_its_team()
    {
        var identity = GatewayIdentityReader.Read(Headers(
            (GatewayIdentityHeaders.Role, "Technician"),
            (GatewayIdentityHeaders.UserId, "tec-3"),
            (GatewayIdentityHeaders.Team, "networks"),
            (GatewayIdentityHeaders.CustomerId, "cus-9")));

        Assert.Equal(new GatewayIdentity(Role.Technician, "tec-3", Team: "networks"), identity);
    }

    [Theory]
    [InlineData(null, "con-1")]
    [InlineData("customer", null)]
    [InlineData("customer", "   ")]
    [InlineData("administrator", "con-1")]
    public void Returns_no_identity_without_a_known_role_or_a_user_id(string? role, string? userId)
    {
        var headers = new HeaderDictionary();
        if (role is not null)
        {
            headers[GatewayIdentityHeaders.Role] = role;
        }

        if (userId is not null)
        {
            headers[GatewayIdentityHeaders.UserId] = userId;
        }

        Assert.Null(GatewayIdentityReader.Read(headers));
    }

    [Fact]
    public async Task Endpoint_requiring_identity_rejects_anonymous_requests_with_401()
    {
        await using var app = await StartAppAsync();

        var response = await app.Client.GetAsync(new Uri("/me", UriKind.Relative), CancellationToken);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal(ErrorCodes.Unauthenticated, body.GetProperty("code").GetString());
    }

    [Fact]
    public async Task Endpoint_requiring_identity_accepts_identified_requests()
    {
        await using var app = await StartAppAsync();

        using var request = Request("/me", "customer", "con-1");
        var response = await app.Client.SendAsync(request, CancellationToken);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("con-1", body.GetProperty("userId").GetString());
        Assert.Equal("customer", body.GetProperty("role").GetString());
    }

    [Fact]
    public async Task Endpoint_requiring_a_role_rejects_other_roles_with_403()
    {
        await using var app = await StartAppAsync();

        using var customerRequest = Request("/internal", "customer", "con-1");
        var rejected = await app.Client.SendAsync(customerRequest, CancellationToken);
        var body = await rejected.Content.ReadFromJsonAsync<JsonElement>(CancellationToken);

        using var technicianRequest = Request("/internal", "technician", "tec-3");
        var accepted = await app.Client.SendAsync(technicianRequest, CancellationToken);

        var anonymous = await app.Client.GetAsync(new Uri("/internal", UriKind.Relative), CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, rejected.StatusCode);
        Assert.Equal(ErrorCodes.Forbidden, body.GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
    }

    private static Task<TestApp> StartAppAsync() => TestApp.StartAsync(endpoints =>
    {
        endpoints.MapGet("/me", (HttpContext httpContext) => httpContext.GetRequiredGatewayIdentity()).RequireIdentity();
        endpoints.MapGroup("/internal").RequireRole(Role.Technician).MapGet("", () => "inside");
    });

    private static HttpRequestMessage Request(string path, string role, string userId)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Add(GatewayIdentityHeaders.Role, role);
        request.Headers.Add(GatewayIdentityHeaders.UserId, userId);
        return request;
    }

    private static HeaderDictionary Headers(params (string Name, string Value)[] pairs)
    {
        var headers = new HeaderDictionary();
        foreach (var (name, value) in pairs)
        {
            headers[name] = value;
        }

        return headers;
    }
}
