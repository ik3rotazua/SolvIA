using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Logging;
using SolvIA.Shared.Observability;

namespace SolvIA.Shared.Tests;

public sealed class CaseContextTests
{
    private const string Category = "SolvIA.Tests.Endpoint";

    private static CancellationToken CancellationToken => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Logs_of_a_case_request_carry_the_service_and_the_case()
    {
        await using var app = await StartAppAsync();

        var response = await app.Client.GetAsync(new Uri("/cases/C-1042/notes", UriKind.Relative), CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var log = Assert.Single(app.Logs.Entries, entry => entry.Category == Category);
        Assert.Equal(TestApp.ServiceName, log.Scope[ObservabilityExtensions.ServiceLogField]);
        Assert.Equal("C-1042", log.Scope[CaseContext.LogField]);
    }

    [Fact]
    public async Task Trace_of_a_case_request_carries_the_case_as_tag_and_baggage()
    {
        await using var app = await StartAppAsync();

        var trace = await app.Client.GetFromJsonAsync<JsonElement>(new Uri("/cases/C-1042/trace", UriKind.Relative), CancellationToken);

        Assert.Equal("C-1042", trace.GetProperty("tag").GetString());
        Assert.Equal("C-1042", trace.GetProperty("baggage").GetString());
        Assert.False(string.IsNullOrWhiteSpace(trace.GetProperty("traceId").GetString()));
    }

    [Fact]
    public async Task Case_is_also_read_from_the_header()
    {
        await using var app = await StartAppAsync();

        using var request = new HttpRequestMessage(HttpMethod.Get, "/other");
        request.Headers.Add(CaseContext.Header, "C-7");
        await app.Client.SendAsync(request, CancellationToken);

        var log = Assert.Single(app.Logs.Entries, entry => entry.Category == Category);
        Assert.Equal("C-7", log.Scope[CaseContext.LogField]);
    }

    [Fact]
    public async Task Case_is_also_read_from_the_incoming_trace_baggage()
    {
        await using var app = await StartAppAsync();

        using var request = new HttpRequestMessage(HttpMethod.Get, "/other");
        request.Headers.Add("traceparent", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01");
        request.Headers.Add("baggage", CaseContext.TraceKey + "=C-9");
        await app.Client.SendAsync(request, CancellationToken);

        var log = Assert.Single(app.Logs.Entries, entry => entry.Category == Category);
        Assert.Equal("C-9", log.Scope[CaseContext.LogField]);
    }

    [Fact]
    public async Task Request_without_a_case_carries_no_case()
    {
        await using var app = await StartAppAsync();

        await app.Client.GetAsync(new Uri("/other", UriKind.Relative), CancellationToken);

        var log = Assert.Single(app.Logs.Entries, entry => entry.Category == Category);
        Assert.Equal(TestApp.ServiceName, log.Scope[ObservabilityExtensions.ServiceLogField]);
        Assert.False(log.Scope.ContainsKey(CaseContext.LogField));
    }

    [Fact]
    public async Task Begin_marks_the_case_outside_a_request()
    {
        await using var app = await StartAppAsync();
        var logger = app.Logs.CreateLogger(Category);
        using var activity = new Activity("consume CaseCreated").Start();

        using (CaseContext.Begin(logger, "C-55"))
        {
            logger.LogInformation("inside");
        }

        logger.LogInformation("outside");

        var inside = Assert.Single(app.Logs.Entries, entry => entry.Message == "inside");
        var outside = Assert.Single(app.Logs.Entries, entry => entry.Message == "outside");
        Assert.Equal("C-55", inside.Scope[CaseContext.LogField]);
        Assert.False(outside.Scope.ContainsKey(CaseContext.LogField));
        Assert.Equal("C-55", activity.GetTagItem(CaseContext.TraceKey));
        Assert.Equal("C-55", activity.GetBaggageItem(CaseContext.TraceKey));
    }

    private static Task<TestApp> StartAppAsync() => TestApp.StartAsync(endpoints =>
    {
        endpoints.MapGet("/cases/{caseId}/notes", (ILoggerFactory loggerFactory) =>
        {
            loggerFactory.CreateLogger(Category).LogInformation("reading notes");
            return "ok";
        });
        endpoints.MapGet("/cases/{caseId}/trace", () => new
        {
            TraceId = Activity.Current?.TraceId.ToString(),
            Tag = Activity.Current?.GetTagItem(CaseContext.TraceKey)?.ToString(),
            Baggage = Activity.Current?.GetBaggageItem(CaseContext.TraceKey),
        });
        endpoints.MapGet("/other", (ILoggerFactory loggerFactory) =>
        {
            loggerFactory.CreateLogger(Category).LogInformation("something else");
            return "ok";
        });
    });
}
