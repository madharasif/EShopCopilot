using System.Diagnostics;
using System.Text.Encodings.Web;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults();

builder.Services.AddHttpClient("ApiService", client =>
{
    client.BaseAddress = new Uri("https+http://apiservice");
    var apiKey = builder.Configuration["Authentication:ApiKey"];
    if (!string.IsNullOrWhiteSpace(apiKey))
    {
        client.DefaultRequestHeaders.Add("X-Api-Key", apiKey);
    }
});

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapMethods("/api/{**path}", ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"], async (HttpContext context, IHttpClientFactory clients) =>
{
    var path = context.Request.Path + context.Request.QueryString;
    using var request = new HttpRequestMessage(new HttpMethod(context.Request.Method), path);

    if (context.Request.ContentLength is > 0 || context.Request.Headers.ContainsKey("Transfer-Encoding"))
    {
        request.Content = new StreamContent(context.Request.Body);
    }

    foreach (var header in context.Request.Headers)
    {
        if (header.Key.Equals("Host", StringComparison.OrdinalIgnoreCase)
            || header.Key.Equals("Content-Length", StringComparison.OrdinalIgnoreCase)
            || header.Key.Equals("X-Api-Key", StringComparison.OrdinalIgnoreCase))
        {
            continue;
        }

        if (!request.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray()))
        {
            request.Content?.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray());
        }
    }

    try
    {
        using var response = await clients.CreateClient("ApiService").SendAsync(
            request,
            HttpCompletionOption.ResponseHeadersRead,
            context.RequestAborted);

        context.Response.StatusCode = (int)response.StatusCode;
        foreach (var header in response.Headers)
        {
            context.Response.Headers[header.Key] = header.Value.ToArray();
        }

        foreach (var header in response.Content.Headers)
        {
            context.Response.Headers[header.Key] = header.Value.ToArray();
        }

        context.Response.Headers.Remove("transfer-encoding");
        await response.Content.CopyToAsync(context.Response.Body, context.RequestAborted);
    }
    catch (HttpRequestException)
    {
        context.Response.StatusCode = StatusCodes.Status502BadGateway;
        await context.Response.WriteAsJsonAsync(new { message = "The API service could not be reached." }, context.RequestAborted);
    }
})
    .WithName("ApiProxy");

app.MapDefaultEndpoints();
app.MapFallback(async context =>
{
    var webRoot = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
    var index = await File.ReadAllTextAsync(Path.Combine(webRoot, "index.html"), context.RequestAborted);
    var requestId = HtmlEncoder.Default.Encode(Activity.Current?.Id ?? context.TraceIdentifier);
    index = index.Replace(
        "<div id=\"root\"></div>",
        $"<div id=\"root\" data-request-id=\"{requestId}\"></div>",
        StringComparison.Ordinal);
    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.WriteAsync(index, context.RequestAborted);
});
app.Run();
