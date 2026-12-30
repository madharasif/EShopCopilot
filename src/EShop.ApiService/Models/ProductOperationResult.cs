namespace EShop.ApiService.Models;

public sealed record ProductOperationResult
{
    public Product? Product { get; init; }
    public string? ValidationError { get; init; }
    public bool NotFound { get; init; }

    public static ProductOperationResult Success(Product product) => new() { Product = product };

    public static ProductOperationResult Invalid(string message) => new() { ValidationError = message };

    public static ProductOperationResult Missing() => new() { NotFound = true };
}
