using EShop.ApiService.Models;
using EShop.ApiService.Services;
using Microsoft.AspNetCore.Authentication;

var builder = WebApplication.CreateBuilder(args);

// Add service defaults & Aspire client integrations.
builder.AddServiceDefaults();

// Add services to the container.
builder.Services.AddProblemDetails();
builder.Services.AddAuthentication("ApiKey")
    .AddScheme<AuthenticationSchemeOptions, ApiKeyAuthenticationHandler>("ApiKey", null);
builder.Services.AddAuthorization();

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddSingleton<IProductService, ProductService>();
builder.Services.AddSingleton<IOrderService, OrderService>();
builder.Services.AddSingleton<ICustomerService, CustomerService>();

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseExceptionHandler();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapGet("/", () => "API service is running. Navigate to /api/products.");

var products = app.MapGroup("/api/products")
    .WithTags("Products");

products.MapGet("/", async (IProductService productService) =>
{
    var allProducts = await productService.GetAllAsync();
    return TypedResults.Ok(allProducts);
});

products.MapGet("/{id:int}", async (int id, IProductService productService) =>
{
    var product = await productService.GetByIdAsync(id);
    return product is null
        ? Results.NotFound()
        : Results.Ok(product);
});

products.MapPost("/", async (Product product, IProductService productService) =>
{
    var result = await productService.CreateProductAsync(product);
    return result.Product is not null
        ? Results.Created($"/api/products/{result.Product.Id}", result.Product)
        : Results.BadRequest(new { message = result.ValidationError });
}).RequireAuthorization();

products.MapPut("/{id:int}", async (int id, Product product, IProductService productService) =>
{
    var result = await productService.UpdateProductAsync(id, product);
    return result.Product is not null
        ? Results.NoContent()
        : result.NotFound
            ? Results.NotFound()
            : Results.BadRequest(new { message = result.ValidationError });
}).RequireAuthorization();

products.MapDelete("/{id:int}", async (int id, IProductService productService) =>
{
    var deleted = await productService.DeleteProductAsync(id);
    return deleted
        ? Results.NoContent()
        : Results.NotFound();
}).RequireAuthorization();

var orders = app.MapGroup("/api/orders")
    .WithTags("Orders");

orders.MapPost("/", async (CreateOrderRequest request, IOrderService orderService) =>
{
    var result = await orderService.CreateOrderAsync(request);
    if (result.Order is not null)
    {
        return Results.Json(result.Order, statusCode: StatusCodes.Status201Created);
    }

    return result.MissingProductId is int productId
        ? Results.NotFound(new { message = $"Product {productId} was not found." })
        : Results.BadRequest(new { message = result.ValidationError });
}).RequireAuthorization();

var customers = app.MapGroup("/api/customers")
    .WithTags("Customers");

customers.MapGet("/", (ICustomerService customerService) =>
    TypedResults.Ok(customerService.GetAll()));

customers.MapGet("/{id:int}", (int id, ICustomerService customerService) =>
{
    var customer = customerService.GetById(id);
    return customer is null
        ? Results.NotFound()
        : Results.Ok(customer);
});

customers.MapPost("/", (CustomerRequest request, ICustomerService customerService) =>
{
    var result = customerService.Create(request);
    return result.Customer is not null
        ? Results.Created($"/api/customers/{result.Customer.Id}", result.Customer)
        : Results.BadRequest(new { message = result.ValidationError });
}).RequireAuthorization();

customers.MapPut("/{id:int}", (int id, CustomerRequest request, ICustomerService customerService) =>
{
    var result = customerService.Update(id, request);
    if (result.Customer is not null)
    {
        return Results.NoContent();
    }

    return result.NotFound
        ? Results.NotFound()
        : Results.BadRequest(new { message = result.ValidationError });
}).RequireAuthorization();

customers.MapDelete("/{id:int}", (int id, ICustomerService customerService) =>
{
    var deleted = customerService.Delete(id);
    return deleted
        ? Results.NoContent()
        : Results.NotFound();
}).RequireAuthorization();

app.MapDefaultEndpoints();

app.Run();
