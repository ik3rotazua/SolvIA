using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace SolvIA.Shared.Errors;

internal sealed class ApiExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var problem = exception switch
        {
            ApiException apiException => FromApiException(apiException),
            BadHttpRequestException badRequest => new ProblemDetails
            {
                Status = badRequest.StatusCode,
                Detail = "La petición no se puede leer.",
            },
            _ => new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Detail = "Error interno del servidor.",
            },
        };

        httpContext.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails = problem,
            Exception = exception,
        });
    }

    private static ProblemDetails FromApiException(ApiException exception)
    {
        var problem = new ProblemDetails { Status = exception.StatusCode, Detail = exception.Message };
        problem.Extensions[ApiErrors.CodeField] = exception.Code;
        if (exception.FieldErrors is { Count: > 0 })
        {
            problem.Extensions[ApiErrors.FieldErrorsField] = exception.FieldErrors;
        }

        return problem;
    }
}
