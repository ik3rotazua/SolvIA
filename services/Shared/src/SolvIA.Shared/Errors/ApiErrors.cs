using System.Diagnostics;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;

namespace SolvIA.Shared.Errors;

public static class ApiErrors
{
    public const string CodeField = "code";
    public const string TraceIdField = "traceId";
    public const string FieldErrorsField = "errors";

    public static IServiceCollection AddApiErrors(this IServiceCollection services)
    {
        services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
        {
            var problem = context.ProblemDetails;
            var statusCode = problem.Status ?? context.HttpContext.Response.StatusCode;
            problem.Status = statusCode;
            problem.Extensions.TryAdd(CodeField, ErrorCodes.FromStatusCode(statusCode));
            problem.Extensions[TraceIdField] = Activity.Current?.TraceId.ToString() ?? context.HttpContext.TraceIdentifier;
        });
        services.AddExceptionHandler<ApiExceptionHandler>();
        return services;
    }

    public static WebApplication UseApiErrors(this WebApplication app)
    {
        ArgumentNullException.ThrowIfNull(app);
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        return app;
    }
}
