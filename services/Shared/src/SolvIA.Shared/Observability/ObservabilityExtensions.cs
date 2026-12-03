using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using SolvIA.Shared.Health;

namespace SolvIA.Shared.Observability;

public static class ObservabilityExtensions
{
    public const string ActivitySourcePrefix = "SolvIA";
    public const string LogFormatKey = "Observability:LogFormat";
    public const string OtlpEndpointKey = "OTEL_EXPORTER_OTLP_ENDPOINT";
    public const string ServiceLogField = "Service";

    private const string TextLogFormat = "text";
    private const string JsonLogFormat = "json";

    public static WebApplicationBuilder AddObservability(this WebApplicationBuilder builder, string serviceName)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentException.ThrowIfNullOrWhiteSpace(serviceName);

        builder.Logging.Configure(options =>
            options.ActivityTrackingOptions = ActivityTrackingOptions.TraceId | ActivityTrackingOptions.SpanId);

        var logFormat = builder.Configuration[LogFormatKey]
            ?? (builder.Environment.IsDevelopment() ? TextLogFormat : JsonLogFormat);

        if (string.Equals(logFormat, TextLogFormat, StringComparison.OrdinalIgnoreCase))
        {
            builder.Logging.AddSimpleConsole(options =>
            {
                options.IncludeScopes = true;
                options.SingleLine = true;
                options.TimestampFormat = "HH:mm:ss.fff ";
            });
        }
        else
        {
            builder.Logging.AddJsonConsole(options =>
            {
                options.IncludeScopes = true;
                options.UseUtcTimestamp = true;
                options.TimestampFormat = "yyyy-MM-ddTHH:mm:ss.fffZ";
            });
        }

        var exportTraces = !string.IsNullOrWhiteSpace(builder.Configuration[OtlpEndpointKey]);

        builder.Services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(serviceName, ActivitySourcePrefix))
            .WithTracing(tracing =>
            {
                tracing
                    .AddSource(ActivitySourcePrefix + ".*")
                    .AddAspNetCoreInstrumentation(options => options.Filter = httpContext =>
                        !httpContext.Request.Path.StartsWithSegments(HealthEndpoints.Route, StringComparison.OrdinalIgnoreCase))
                    .AddHttpClientInstrumentation();

                if (exportTraces)
                {
                    tracing.AddOtlpExporter();
                }
            });

        return builder;
    }

    public static WebApplication UseCaseContext(this WebApplication app)
    {
        ArgumentNullException.ThrowIfNull(app);

        app.Use(async (HttpContext httpContext, RequestDelegate next) =>
        {
            var service = httpContext.RequestServices.GetRequiredService<ServiceInfo>();
            var logger = httpContext.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger(ActivitySourcePrefix + ".Request");

            using var serviceScope = logger.BeginScope(new Dictionary<string, object> { [ServiceLogField] = service.Name });
            using var caseScope = CaseContext.FromRequest(httpContext) is { } caseId
                ? CaseContext.Begin(logger, caseId)
                : null;

            await next(httpContext);
        });

        return app;
    }
}
