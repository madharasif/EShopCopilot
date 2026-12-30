# EShop Copilot

EShop Copilot is a .NET 10 and .NET Aspire sample e-commerce application. The `EShop.Web` ASP.NET Core project serves a React + TypeScript single-page application, and proxies its API requests to the ASP.NET Core API through Aspire service discovery.

## Features

- React + TypeScript frontend with Redux Toolkit state and RTK Query data access
- Product and customer create, lookup, edit, delete, and list workflows
- Cart and checkout with order confirmation
- Accessible form validation, loading, empty, status, and error messages
- Counter sample page and retained Weather navigation route (weather data is not provided)
- ASP.NET Core minimal API, health checks, service discovery, and Aspire dashboard
- Product, customer, and order services with API-owned JSON-file persistence

## Architecture

| Project | Description |
| --- | --- |
| `EShop.AppHost` | Aspire app host; orchestrates the API and web frontend |
| `EShop.ApiService` | ASP.NET Core minimal API for products, customers, and orders |
| `EShop.Web` | ASP.NET Core SPA host, API proxy, and the React client in `Client/` |
| `EShop.ServiceDefaults` | Shared Aspire configuration, health checks, service discovery, and resilience |

```text
Browser (React SPA)
  | relative /api requests
  v
EShop.Web (ASP.NET Core: serves wwwroot/index.html and proxies /api)
  | Aspire service discovery + server-side API key
  v
EShop.ApiService (Minimal API)
```

The browser only calls relative `/api/...` endpoints on the web origin. API service addressing and the `X-Api-Key` are configured on the server and are never sent as frontend configuration. The API key is read from `Authentication:ApiKey` configuration; the checked-in development configuration is for local development only. Use .NET user secrets or environment variables for non-development values.

## Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [.NET Aspire tooling](https://learn.microsoft.com/dotnet/aspire/fundamentals/setup-tooling)
- Node.js 20+ and npm (frontend restore/build)
- Visual Studio 2022, Visual Studio Code, or another compatible IDE

## Run the application

From the repository root:

```powershell
dotnet restore src/EShop.sln
dotnet run --project src/EShop.AppHost/EShop.AppHost.csproj
```

The Aspire dashboard provides the web frontend and API links. The `EShop.Web` build target runs `npm ci` and `npm run build` in `src/EShop.Web/Client`, placing the production SPA assets in `src/EShop.Web/wwwroot`. Direct navigation and refreshes of SPA routes are handled by the ASP.NET fallback.

To restore, type-check, or build only the React app:

```powershell
cd src/EShop.Web/Client
npm ci
npm run typecheck
npm run build
```

To use Vite's development server alongside the web host, set `VITE_WEB_PROXY_TARGET` to the URL for `EShop.Web` before starting `npm run dev`. Vite forwards `/api` requests to that ASP.NET host, so the server-side proxy still resolves the API and supplies its key. The value is intentionally not hard-coded; use the URL from the chosen launch profile or Aspire dashboard. The development server serves the React client on its own port; ASP.NET remains the production/static host.

## API

The API is available directly from the API service for development, or through the same-origin proxy at the web host:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/products` | Get all products |
| `GET` | `/api/products/{id}` | Get a product by ID |
| `POST` | `/api/products` | Create a product |
| `PUT` | `/api/products/{id}` | Update a product |
| `DELETE` | `/api/products/{id}` | Delete a product |
| `GET` | `/api/customers` | Get all customers |
| `GET` | `/api/customers/{id}` | Get a customer by ID |
| `POST` | `/api/customers` | Create a customer |
| `PUT` | `/api/customers/{id}` | Update a customer |
| `DELETE` | `/api/customers/{id}` | Delete a customer |
| `POST` | `/api/orders` | Place an order |

Requests requiring authorization use the API key on the server-to-server proxy request. Integration request examples are in `src/EShop.ApiService/EShop.ApiService.http`.

## Build and run services separately

```powershell
dotnet restore src/EShop.sln
dotnet build src/EShop.sln
dotnet run --project src/EShop.ApiService/EShop.ApiService.csproj
dotnet run --project src/EShop.Web/EShop.Web.csproj
```

When running `EShop.Web` outside Aspire, configure service discovery to point to a running API and set the matching `Authentication:ApiKey` server-side. The API service's URL can be obtained from its launch profile or `dotnet run` output. Do not put keys in `Client/` or Vite environment variables.

## Project structure

```text
EShopCopilot/
├── src/
│   ├── EShop.AppHost/
│   ├── EShop.ApiService/
│   ├── EShop.ServiceDefaults/
│   ├── EShop.Web/
│   │   ├── Client/          # React, TypeScript, Redux Toolkit, Vite
│   │   ├── wwwroot/         # Generated production SPA
│   │   └── Program.cs       # Static host and server-side API proxy
│   └── EShop.sln
└── README.md
```

## Data and unsupported routes

Products, customers, and orders are managed through the current APIs and persisted by the API service in JSON files. Orders can be placed and confirmed; the API does not expose an order listing endpoint. Weather remains in the navigation for route compatibility but no weather page data source or API exists, so that route explains the data is unavailable rather than fabricating forecasts.
