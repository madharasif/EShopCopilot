import { useEffect } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { CounterPage } from "./pages/CounterPage";
import { CustomersPage } from "./pages/CustomersPage";
import { HomePage } from "./pages/HomePage";
import { OrdersPage } from "./pages/OrdersPage";
import { ProductsPage } from "./pages/ProductsPage";
import { WeatherPage } from "./pages/WeatherPage";

const navigation = [
  { to: "/", label: "Home", icon: "⌂", end: true },
  { to: "/products", label: "Products", icon: "▣" },
  { to: "/orders", label: "Orders", icon: "🛒" },
  { to: "/customers", label: "Customers", icon: "♙" },
  { to: "/counter", label: "Counter", icon: "+" },
  { to: "/weather", label: "Weather", icon: "☼" },
];

export function App() {
  const location = useLocation();
  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "Home",
      "/products": "Products",
      "/customers": "Customers",
      "/orders": "Place an order",
      "/counter": "Counter",
      "/weather": "Weather",
      "/error": "Error",
    };
    document.title = `${titles[location.pathname.toLowerCase()] ?? "EShop"} | EShop`;
  }, [location.pathname]);

  if (location.pathname.toLowerCase() === "/error") {
    const requestId = document.getElementById("root")?.dataset.requestId;
    return <main className="error-page"><h1 className="danger-text">Error.</h1><h2>An error occurred while processing your request.</h2>{requestId && <p><strong>Request ID:</strong> <code>{requestId}</code></p>}<h3>Development Mode</h3><p>For local debugging, run with <strong>ASPNETCORE_ENVIRONMENT=Development</strong>. Do not enable Development mode in deployed applications.</p><p>Return to the <a href="/">EShop home page</a> and try again.</p></main>;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/">EShop<span>SHOP MANAGEMENT</span></NavLink>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <span aria-hidden="true" className="nav-icon">{item.icon}</span>{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">Store administration</div>
      </aside>
      <div className="main-column">
        <header className="topbar"><a href="https://learn.microsoft.com/aspnet/core/" target="_blank" rel="noreferrer">About</a></header>
        <main className="content" id="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/counter" element={<CounterPage />} />
            <Route path="/weather" element={<WeatherPage />} />
            <Route path="/Error" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return <section><h1>Page not found</h1><p>The requested page does not exist.</p><NavLink to="/">Return home</NavLink></section>;
}
