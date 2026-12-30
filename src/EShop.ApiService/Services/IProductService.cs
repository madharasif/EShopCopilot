using EShop.ApiService.Models;

namespace EShop.ApiService.Services;

public interface IProductService
{
    Task<IReadOnlyCollection<Product>> GetAllAsync();
    Task<Product?> GetByIdAsync(int id);
    Task<ProductOperationResult> CreateProductAsync(Product product);
    Task<ProductOperationResult> UpdateProductAsync(int id, Product product);
    Task<bool> DeleteProductAsync(int id);
}
