import { Link } from "react-router-dom";

export function HomePage() {
  return (
    <>
      <div className="page-heading"><span className="eyebrow">OVERVIEW</span><h1>Welcome to EShop</h1><p>Browse and manage the products available in the shop.</p></div>
      <section className="card home-card">
        <div className="card-body">
          <div className="card-icon" aria-hidden="true">▣</div>
          <h2>Product management</h2>
          <p>Create products, look up product details, and remove products from the catalog.</p>
          <Link className="button primary" to="/products">Manage products <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </>
  );
}
