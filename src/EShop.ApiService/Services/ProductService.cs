using System.Text.Json;
using System.Collections.Concurrent;
using EShop.ApiService.Models;

namespace EShop.ApiService.Services;

public class ProductService : IProductService
{
    private static readonly SemaphoreSlim PersistGate = new(1, 1);
    private readonly ConcurrentDictionary<int, Product> _products = new();
    private readonly string _dataFile;
    private int _nextId;

    public ProductService()
    {
        _dataFile = Path.Combine(AppContext.BaseDirectory, "eshop-products.json");
        if (File.Exists(_dataFile))
        {
            var storedProducts = JsonSerializer.Deserialize<List<Product>>(File.ReadAllText(_dataFile));
            if (storedProducts is not null)
            {
                foreach (var product in storedProducts)
                {
                    _products[product.Id] = product;
                }
            }
        }
        else
        {
            var seedProducts = new[]
            {
            new Product
            {
                Id = 1,
                Name = "Wireless Headphones",
                Description = "Over-ear wireless headphones",
                Price = 129.99m,
                ImageUrl = "https://example.com/headphones.jpg"
            },
            new Product
            {
                Id = 2,
                Name = "Smart Watch",
                Description = "Fitness and notification smartwatch",
                Price = 199.99m,
                ImageUrl = "https://example.com/smart-watch.jpg"
            }
            };

            foreach (var product in seedProducts)
            {
                _products[product.Id] = product;
            }
            Persist();
        }

        _nextId = _products.Keys.DefaultIfEmpty(0).Max();
    }

    public async Task<IReadOnlyCollection<Product>> GetAllAsync()
    {
        await Task.CompletedTask;
        return _products.Values
            .OrderBy(product => product.Id)
            .ToArray();
    }

    public async Task<Product?> GetByIdAsync(int id)
    {
        await Task.CompletedTask;
        return _products.TryGetValue(id, out var product) ? product : null;
    }

    public async Task<ProductOperationResult> CreateProductAsync(Product product)
    {
        var validationError = Validate(product);
        if (validationError is not null)
        {
            return ProductOperationResult.Invalid(validationError);
        }

        var id = Interlocked.Increment(ref _nextId);
        var createdProduct = new Product
        {
            Id = id,
            Name = product.Name.Trim(),
            Description = product.Description.Trim(),
            Price = product.Price,
            ImageUrl = product.ImageUrl.Trim()
        };

        _products[id] = createdProduct;
        await PersistAsync();
        return ProductOperationResult.Success(createdProduct);
    }

    public async Task<ProductOperationResult> UpdateProductAsync(int id, Product product)
    {
        var validationError = Validate(product);
        if (validationError is not null)
        {
            return ProductOperationResult.Invalid(validationError);
        }

        var updatedProduct = new Product
        {
            Id = id,
            Name = product.Name.Trim(),
            Description = product.Description.Trim(),
            Price = product.Price,
            ImageUrl = product.ImageUrl.Trim()
        };

        while (_products.TryGetValue(id, out var existingProduct))
        {
            if (_products.TryUpdate(id, updatedProduct, existingProduct))
            {
                await PersistAsync();
                return ProductOperationResult.Success(updatedProduct);
            }
        }

        return ProductOperationResult.Missing();
    }

    public async Task<bool> DeleteProductAsync(int id)
    {
        if (!_products.TryRemove(id, out _))
        {
            return false;
        }

        await PersistAsync();
        return true;
    }

    private static string? Validate(Product product)
    {
        if (string.IsNullOrWhiteSpace(product.Name) || product.Name.Length > 120)
        {
            return "Name is required and must be 120 characters or fewer.";
        }

        if (product.Description.Length > 500)
        {
            return "Description must be 500 characters or fewer.";
        }

        if (product.Price <= 0 || product.Price > 1_000_000m)
        {
            return "Price must be greater than zero and no more than 1000000.";
        }

        if (product.ImageUrl.Length > 2048)
        {
            return "Image URL must be 2048 characters or fewer.";
        }

        return null;
    }

    private void Persist()
    {
        var json = JsonSerializer.Serialize(_products.Values.OrderBy(product => product.Id));
        File.WriteAllText(_dataFile, json);
    }

    private async Task PersistAsync()
    {
        await PersistGate.WaitAsync();
        try
        {
            var json = JsonSerializer.Serialize(_products.Values.OrderBy(product => product.Id));
            await File.WriteAllTextAsync(_dataFile, json);
        }
        finally
        {
            PersistGate.Release();
        }
    }
}
