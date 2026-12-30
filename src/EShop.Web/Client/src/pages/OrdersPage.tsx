import { FormEvent, useState } from "react";
import { useCreateOrderMutation, useGetProductsQuery } from "../api";
import { useAppDispatch, useAppSelector } from "../hooks";
import { addToCart, clearCart, decreaseQuantity, increaseQuantity, removeFromCart } from "../store";
import type { CustomerDraft, FormErrors } from "../ui";
import { Alert, formatMoney, requestError, validateCheckout } from "../ui";
import type { Order, Product } from "../types";

const blankCheckout: CustomerDraft = { name: "", email: "", shippingAddress: "" };

export function OrdersPage() {
  const { data: products = [], isLoading, isFetching, refetch, error: loadError } = useGetProductsQuery();
  const cart = useAppSelector((state) => state.shop.cart);
  const dispatch = useAppDispatch();
  const [createOrder, orderState] = useCreateOrderMutation();
  const [checkout, setCheckout] = useState<CustomerDraft>(blankCheckout);
  const [errors, setErrors] = useState<FormErrors>({});
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const total = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateCheckout(checkout);
    setErrors(validation);
    if (Object.keys(validation).length) return;
    if (!cart.length) { setErrorMessage("Add at least one product to your cart before placing an order."); return; }
    setErrorMessage(""); setStatusMessage("");
    try {
      const order = await createOrder({
        ...checkout,
        items: cart.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      }).unwrap();
      setCreatedOrder(order);
      setStatusMessage(`Order ${order.id} was placed successfully.`);
      dispatch(clearCart());
      setCheckout(blankCheckout);
    } catch (error) {
      setErrorMessage(requestError(error, "Could not place the order"));
    }
  }

  return <>
    <div className="page-heading"><span className="eyebrow">CHECKOUT</span><h1>Place an order</h1><p>Choose products, review your cart, and enter delivery details.</p></div>
    {errorMessage && <Alert kind="error">{errorMessage}</Alert>}
    {loadError && <Alert kind="error">{requestError(loadError, "Could not load products from the product service")}</Alert>}
    {statusMessage && <Alert kind="success">{statusMessage}</Alert>}
    {createdOrder && <section className="card order-confirmation" aria-label="Order confirmation"><div className="card-body">
      <span className="eyebrow">CONFIRMED</span><h2>Order #{createdOrder.id} placed</h2><p>Status: {createdOrder.status}</p>
      <ul className="order-lines">{createdOrder.items.map((item, index) => <li key={`${item.productId}-${index}`}><span>{item.productName} × {item.quantity}</span><span>{formatMoney(item.lineTotal)}</span></li>)}</ul>
      <p className="total-line"><span>Total</span><strong>{formatMoney(createdOrder.total)}</strong></p>
    </div></section>}
    <div className="columns order-columns">
      <section className="card"><div className="card-body">
        <div className="section-title"><h2>Available products</h2><button className="button small secondary" onClick={() => void refetch()} disabled={orderState.isLoading || isFetching}>Refresh</button></div>
        {isLoading ? <p role="status">Loading products...</p> : products.length === 0 ? <p className="muted">No products are available.</p> :
          <div className="list">{products.map((product) => <AvailableProduct key={product.id} product={product} onAdd={() => { dispatch(addToCart(product)); setCreatedOrder(null); setStatusMessage(""); setErrorMessage(""); }} disabled={orderState.isLoading} />)}</div>}
      </div></section>
      <section className="card"><div className="card-body">
        <h2>Your cart</h2>
        {cart.length === 0 ? <p className="muted">Your cart is empty.</p> : <>
          <ul className="cart-list">{cart.map(({ product, quantity }) => <li key={product.id}>
            <div className="cart-head"><div><h3>{product.name}</h3><span>{formatMoney(product.price)} each</span></div><button className="button small danger-outline" onClick={() => dispatch(removeFromCart(product.id))} disabled={orderState.isLoading}>Remove</button></div>
            <div className="quantity-row"><button className="button small secondary" aria-label={`Decrease ${product.name} quantity`} onClick={() => dispatch(decreaseQuantity(product.id))} disabled={orderState.isLoading}>−</button><span aria-live="polite">{quantity}</span><button className="button small secondary" aria-label={`Increase ${product.name} quantity`} onClick={() => dispatch(increaseQuantity(product.id))} disabled={orderState.isLoading}>+</button><strong>{formatMoney(product.price * quantity)}</strong></div>
          </li>)}</ul>
          <p className="total-line"><span>Estimated total</span><strong>{formatMoney(total)}</strong></p>
        </>}
        <form onSubmit={submit} noValidate>
          <CheckoutField label="Name" name="name" value={checkout.name} maxLength={120} error={errors.name} onChange={(value) => setCheckout({ ...checkout, name: value })} />
          <CheckoutField label="Email" name="email" type="email" value={checkout.email} maxLength={254} error={errors.email} onChange={(value) => setCheckout({ ...checkout, email: value })} />
          <CheckoutField label="Shipping address" name="shipping-address" value={checkout.shippingAddress} maxLength={500} error={errors.shippingAddress} textarea onChange={(value) => setCheckout({ ...checkout, shippingAddress: value })} />
          <button className="button primary full-width" type="submit" disabled={orderState.isLoading || isLoading || cart.length === 0}>{orderState.isLoading ? "Placing order…" : "Place order"}</button>
        </form>
      </div></section>
    </div>
  </>;
}

function AvailableProduct({ product, onAdd, disabled }: { product: Product; onAdd: () => void; disabled: boolean }) {
  return <article className="list-item item-head"><div><h3>{product.name}</h3><p>{product.description}</p><strong>{formatMoney(product.price)}</strong></div><button className="button small outline" onClick={onAdd} disabled={disabled}>Add to cart</button></article>;
}

function CheckoutField({ label, name, value, maxLength, error, onChange, type = "text", textarea = false }: {
  label: string;
  name: string;
  value: string;
  maxLength: number;
  error?: string;
  onChange: (value: string) => void;
  type?: string;
  textarea?: boolean;
}) {
  return <div className="field"><label htmlFor={`checkout-${name}`}>{label}</label>{textarea ?
    <textarea id={`checkout-${name}`} maxLength={maxLength} rows={3} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} /> :
    <input id={`checkout-${name}`} type={type} maxLength={maxLength} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} />}
    {error && <span className="field-error">{error}</span>}
  </div>;
}
