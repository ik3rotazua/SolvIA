using Microsoft.AspNetCore.Http;

namespace SolvIA.Shared.Errors;

public class ApiException : Exception
{
    public ApiException(int statusCode, string code, string message, IReadOnlyDictionary<string, string[]>? fieldErrors = null)
        : base(message)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(code);
        StatusCode = statusCode;
        Code = code;
        FieldErrors = fieldErrors;
    }

    public int StatusCode { get; }

    public string Code { get; }

    public IReadOnlyDictionary<string, string[]>? FieldErrors { get; }

    public static ApiException InvalidRequest(string message, IReadOnlyDictionary<string, string[]>? fieldErrors = null) =>
        new(StatusCodes.Status400BadRequest, ErrorCodes.InvalidRequest, message, fieldErrors);

    public static ApiException Unauthenticated(string message = "Falta identificarse.") =>
        new(StatusCodes.Status401Unauthorized, ErrorCodes.Unauthenticated, message);

    public static ApiException Forbidden(string message = "No tienes permiso para hacer esto.") =>
        new(StatusCodes.Status403Forbidden, ErrorCodes.Forbidden, message);

    public static ApiException NotFound(string message = "No existe lo que se ha pedido.") =>
        new(StatusCodes.Status404NotFound, ErrorCodes.NotFound, message);

    public static ApiException Conflict(string message) =>
        new(StatusCodes.Status409Conflict, ErrorCodes.Conflict, message);
}
