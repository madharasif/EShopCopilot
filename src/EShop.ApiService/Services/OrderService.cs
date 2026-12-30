using System.Collections.Concurrent;
using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using EShop.ApiService.Models;

namespace EShop.ApiService.Services;

public class OrderService : IOrderService
{
    private static readonly SemaphoreSlim PersistGate = new(1, 1);
    private readonly IProductService _productService;
    private readonly ConcurrentDictionary<int, Order> _orders = new();
    private readonly string _dataFile = Path.Combine(AppContext.BaseDirectory, "eshop-orders.json");
    private int _nextId;

    public OrderService(IProductService productService)
    {
        _productService = productService;
        if (File.Exists(_dataFile))
        {
            var storedOrders = JsonSerializer.Deserialize<List<Order>>(File.ReadAllText(_dataFile));
            if (storedOrders is not null)
            {
                foreach (var order in storedOrders)
                {
                    _orders[order.Id] = order;
                }
            }
        }

        _nextId = _orders.Keys.DefaultIfEmpty(0).Max();
    }

    public async Task<OrderCreationResult> CreateOrderAsync(CreateOrderRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.CustomerName) || request.CustomerName.Length > 120)
        {
            return OrderCreationResult.Invalid("Customer name is required and must be 120 characters or fewer.");
        }

        if (string.IsNullOrWhiteSpace(request.Email)
            || request.Email.Length > 254
            || !new EmailAddressAttribute().IsValid(request.Email))
        {
            return OrderCreationResult.Invalid("A valid email address is required.");
        }

        if (string.IsNullOrWhiteSpace(request.ShippingAddress) || request.ShippingAddress.Length > 500)
        {
            return OrderCreationResult.Invalid("Shipping address is required and must be 500 characters or fewer.");
        }

        if (request.Items is not { Count: > 0 })
        {
            return OrderCreationResult.Invalid("An order must contain at least one item.");
        }

        if (request.Items.Any(item => item is null || item.ProductId <= 0 || item.Quantity <= 0))
        {
            return OrderCreationResult.Invalid("Every order item must have a valid product ID and positive quantity.");
        }

        var orderLines = new List<OrderLine>(request.Items.Count);
        decimal total = 0;
        foreach (var item in request.Items)
        {
            var product = await _productService.GetByIdAsync(item!.ProductId);
            if (product is null)
            {
                return OrderCreationResult.ProductNotFound(item.ProductId);
            }

            if (product.Price <= 0 || product.Price > decimal.MaxValue / item.Quantity)
            {
                return OrderCreationResult.Invalid($"Product {product.Id} has a price that cannot be ordered.");
            }

            var lineTotal = product.Price * item.Quantity;
            if (lineTotal > decimal.MaxValue - total)
            {
                return OrderCreationResult.Invalid("The order total exceeds the supported amount.");
            }

            orderLines.Add(new OrderLine
            {
                ProductId = product.Id,
                ProductName = product.Name,
                Quantity = item.Quantity,
                UnitPrice = product.Price,
                LineTotal = lineTotal
            });
            total += lineTotal;
        }

        var order = new Order
        {
            Id = Interlocked.Increment(ref _nextId),
            CustomerName = request.CustomerName.Trim(),
            Email = request.Email.Trim(),
            ShippingAddress = request.ShippingAddress.Trim(),
            Items = orderLines,
            Total = total,
            CreatedAtUtc = DateTimeOffset.UtcNow,
            Status = "Placed"
        };

        _orders[order.Id] = order;
        await PersistAsync();
        return OrderCreationResult.Success(order);
    }

    private async Task PersistAsync()
    {
        await PersistGate.WaitAsync();
        try
        {
            var json = JsonSerializer.Serialize(_orders.Values.OrderBy(order => order.Id));
            await File.WriteAllTextAsync(_dataFile, json);
        }
        finally
        {
            PersistGate.Release();
        }
    }
}
