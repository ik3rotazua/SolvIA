using System.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace SolvIA.Shared.Observability;

public static class CaseContext
{
    public const string TraceKey = "case.id";
    public const string LogField = "CaseId";
    public const string RouteParameter = "caseId";
    public const string Header = "X-Solvia-Case-Id";

    public static IDisposable? Begin(ILogger logger, string caseId)
    {
        ArgumentNullException.ThrowIfNull(logger);
        ArgumentException.ThrowIfNullOrWhiteSpace(caseId);

        var activity = Activity.Current;
        if (activity is not null)
        {
            activity.SetTag(TraceKey, caseId);
            activity.SetBaggage(TraceKey, caseId);
        }

        return logger.BeginScope(new Dictionary<string, object> { [LogField] = caseId });
    }

    public static string? FromRequest(HttpContext httpContext)
    {
        ArgumentNullException.ThrowIfNull(httpContext);

        return Normalize(httpContext.Request.RouteValues[RouteParameter]?.ToString())
            ?? Normalize(httpContext.Request.Headers[Header].ToString())
            ?? Normalize(Activity.Current?.GetBaggageItem(TraceKey));
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
