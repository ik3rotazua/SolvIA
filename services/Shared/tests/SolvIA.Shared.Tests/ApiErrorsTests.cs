using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using SolvIA.Shared.Errors;

namespace SolvIA.Shared.Tests;

public sealed class ApiErrorsTests
{
    private static CancellationToken CancellationToken => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ApiException_is_returned_with_its_status_code_and_message()
    {
        await using var app = await TestApp.StartAsync(endpoints => endpoints.MapGet("/fails", string () =>
            throw new ApiException(409, "case_closed", "El caso ya está cerrado.")));

        var response = await app.Client.GetAsync(new Uri("/fails", UriKind.Relative), CancellationToken);
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(409, body.GetProperty("status").GetInt32());
        Assert.Equal("case_closed", body.GetProperty("code").GetString());
        Assert.Equal("El caso ya está cerrado.", body.GetProperty("detail").GetString());
        Assert.False(string.IsNullOrWhiteSpace(body.GetProperty("traceId").GetString()));
    }

    [Fact]
    public async Task Field_errors_are_returned_under_errors()
    {
        var fieldErrors = new Dictionary<string, string[]> { ["subject"] = ["El asunto es obligatorio."] };
        await using var app = await TestApp.StartAsync(endpoints => endpoints.MapPost("/cases", string () =>
            throw ApiException.InvalidRequest("Faltan datos.", fieldErrors)));

        var response = await app.Client.PostAsync(new Uri("/cases", UriKind.Relative), null, CancellationToken);
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(ErrorCodes.InvalidRequest, body.GetProperty("code").GetString());
        Assert.Equal("El asunto es obligatorio.", body.GetProperty("errors").GetProperty("subject")[0].GetString());
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Development")]
    public async Task Unexpected_exception_is_returned_as_500_without_internal_details(string environment)
    {
        await using var app = await TestApp.StartAsync(
            endpoints => endpoints.MapGet("/breaks", string () => throw new InvalidOperationException("secret connection string")),
            environment: environment);

        var response = await app.Client.GetAsync(new Uri("/breaks", UriKind.Relative), CancellationToken);
        var text = await response.Content.ReadAsStringAsync(CancellationToken);
        var body = JsonDocument.Parse(text).RootElement;

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal(ErrorCodes.InternalError, body.GetProperty("code").GetString());
        Assert.Equal("Error interno del servidor.", body.GetProperty("detail").GetString());
        Assert.DoesNotContain("secret", text, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("InvalidOperationException", text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Unknown_route_is_returned_in_the_common_format()
    {
        await using var app = await TestApp.StartAsync();

        var response = await app.Client.GetAsync(new Uri("/missing", UriKind.Relative), CancellationToken);
        var body = await ReadJsonAsync(response);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal(404, body.GetProperty("status").GetInt32());
        Assert.Equal(ErrorCodes.NotFound, body.GetProperty("code").GetString());
    }

    [Fact]
    public void Factory_methods_set_status_code_and_code()
    {
        Assert.Equal((400, ErrorCodes.InvalidRequest), StatusAndCode(ApiException.InvalidRequest("x")));
        Assert.Equal((401, ErrorCodes.Unauthenticated), StatusAndCode(ApiException.Unauthenticated()));
        Assert.Equal((403, ErrorCodes.Forbidden), StatusAndCode(ApiException.Forbidden()));
        Assert.Equal((404, ErrorCodes.NotFound), StatusAndCode(ApiException.NotFound()));
        Assert.Equal((409, ErrorCodes.Conflict), StatusAndCode(ApiException.Conflict("x")));
    }

    [Theory]
    [InlineData(400, ErrorCodes.InvalidRequest)]
    [InlineData(401, ErrorCodes.Unauthenticated)]
    [InlineData(403, ErrorCodes.Forbidden)]
    [InlineData(404, ErrorCodes.NotFound)]
    [InlineData(409, ErrorCodes.Conflict)]
    [InlineData(413, ErrorCodes.PayloadTooLarge)]
    [InlineData(429, ErrorCodes.TooManyRequests)]
    [InlineData(500, ErrorCodes.InternalError)]
    [InlineData(502, ErrorCodes.InternalError)]
    [InlineData(503, ErrorCodes.Unavailable)]
    [InlineData(418, ErrorCodes.Unknown)]
    public void Every_status_code_maps_to_a_code(int statusCode, string code) =>
        Assert.Equal(code, ErrorCodes.FromStatusCode(statusCode));

    private static (int StatusCode, string Code) StatusAndCode(ApiException exception) => (exception.StatusCode, exception.Code);

    private static async Task<JsonElement> ReadJsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync(CancellationToken)).RootElement;
}
