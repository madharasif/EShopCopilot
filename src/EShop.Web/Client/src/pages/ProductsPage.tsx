import { FormEvent, useState } from "react";
import {
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetProductsQuery,
  useLazyGetProductQuery,
  useUpdateProductMutation,
} from "../api";
import type { Product } from "../types";
import { Alert, formatMoney, isNotFound, requestError, validateProduct, type FormErrors, type ProductDraft } from "../ui";

const emptyDraft: ProductDraft = { name: "", description: "", price: "", imageUrl: "" };

export function ProductsPage() {
  const { data: products = [], isLoading, isFetching, refetch, error: loadError } = useGetProductsQuery();
  const [createProduct, createState] = useCreateProductMutation();
  const [updateProduct, updateState] = useUpdateProductMutation();
  const [deleteProduct, deleteState] = useDeleteProductMutation();
  const [getProduct] = useLazyGetProductQuery();
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [editDraft, setEditDraft] = useState<ProductDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [lookupId, setLookupId] = useState("1");
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [editErrors, setEditErrors] = useState<FormErrors>({});
  const [lookupError, setLookupError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const isBusy = createState.isLoading || updateState.isLoading || deleteState.isLoading;

  async function submitNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateProduct(draft);
    setFormErrors(errors);
    if (Object.keys(errors).length) return;
    setErrorMessage(""); setStatusMessage("");
    try {
      const created = await createProduct({ ...draft, price: Number(draft.price) }).unwrap();
      setDraft(emptyDraft);
      setStatusMessage(`Created product '${created.name}' (ID ${created.id}).`);
    } catch (error) {
      setErrorMessage(requestError(error, "Could not create the product"));
    }
  }

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = Number(lookupId);
    if (!Number.isInteger(id) || id < 1) { setLookupError("Enter a product ID greater than zero."); setSelected(null); return; }
    setLookupError(""); setErrorMessage(""); setStatusMessage(""); setSelected(null);
    try {
      setSelected(await getProduct(id).unwrap());
    } catch (error) {
      if (isNotFound(error)) setLookupError(`No product was found with ID ${id}.`);
      else setLookupError(requestError(error, "Could not retrieve the product"));
    }
  }

  function beginEdit(product: Product) {
    setEditingId(product.id);
    setEditDraft({ name: product.name, description: product.description, price: String(product.price), imageUrl: product.imageUrl });
    setEditErrors({}); setErrorMessage(""); setStatusMessage("");
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId === null) return;
    const errors = validateProduct(editDraft);
    setEditErrors(errors);
    if (Object.keys(errors).length) return;
    const id = editingId;
    setErrorMessage(""); setStatusMessage("");
    try {
      await updateProduct({ id, ...editDraft, price: Number(editDraft.price) }).unwrap();
      setEditingId(null);
      setStatusMessage(`Updated product '${editDraft.name}' (ID ${id}).`);
      if (selected?.id === id) setSelected({ ...selected, ...editDraft, price: Number(editDraft.price) });
    } catch (error) {
      setErrorMessage(isNotFound(error) ? `No product was found with ID ${id}.` : requestError(error, "Could not update the product"));
    }
  }

  async function removeProduct(id: number) {
    setErrorMessage(""); setStatusMessage("");
    try {
      await deleteProduct(id).unwrap();
      setStatusMessage(`Deleted product ${id}.`);
      if (selected?.id === id) setSelected(null);
      if (editingId === id) setEditingId(null);
    } catch (error) {
      setErrorMessage(isNotFound(error) ? `No product was found with ID ${id}.` : requestError(error, "Could not delete the product"));
    }
  }

  return (
    <>
      <PageHeading eyebrow="CATALOG" title="Products" description="Manage the product catalog through the product service." />
      {errorMessage && <Alert kind="error">{errorMessage}</Alert>}
      {loadError && <Alert kind="error">{requestError(loadError, "Could not load products from the product service")}</Alert>}
      {statusMessage && <Alert kind="success">{statusMessage}</Alert>}
      <div className="columns">
        <section className="card">
          <div className="card-body">
            <h2>Create a product</h2>
            <form onSubmit={submitNew} noValidate>
              <ProductFields draft={draft} setDraft={setDraft} errors={formErrors} prefix="new-product" />
              <button className="button primary" disabled={isBusy}>{createState.isLoading ? "Creating…" : "Create product"}</button>
            </form>
          </div>
        </section>
        <div className="stack">
          <section className="card"><div className="card-body">
            <h2>Get a product</h2>
            <form className="inline-form" onSubmit={lookup} noValidate>
              <label className="sr-only" htmlFor="product-lookup-id">Product ID</label>
              <input id="product-lookup-id" type="number" min="1" value={lookupId} onChange={(event) => setLookupId(event.target.value)} />
              <button className="button outline" disabled={isBusy}>Get product</button>
            </form>
            {lookupError && <p className="field-error" role="alert">{lookupError}</p>}
            {selected && <div className="selection-result"><h3>{selected.name} <small>#{selected.id}</small></h3><p>{selected.description}</p><strong>{formatMoney(selected.price)}</strong></div>}
          </div></section>
          <section className="card"><div className="card-body">
            <div className="section-title"><h2>All products</h2><button className="button small secondary" onClick={() => void refetch()} disabled={isBusy || isFetching}>Refresh</button></div>
            {isLoading ? <p role="status">Loading products...</p> : products.length === 0 ? <p className="muted">No products found.</p> :
              <div className="list">
                {products.map((product) => <article className="list-item" key={product.id}>
                  <div className="item-head">
                    <div><h3>{product.name} <small>#{product.id}</small></h3><p>{product.description}</p><strong>{formatMoney(product.price)}</strong></div>
                    <div className="button-row"><button className="button small outline" onClick={() => beginEdit(product)} disabled={isBusy}>Edit</button><button className="button small danger-outline" onClick={() => void removeProduct(product.id)} disabled={isBusy}>Delete</button></div>
                  </div>
                  {editingId === product.id && <form className="edit-form" onSubmit={saveEdit} noValidate>
                    <ProductFields draft={editDraft} setDraft={setEditDraft} errors={editErrors} prefix={`edit-product-${product.id}`} />
                    <div className="button-row"><button className="button primary" disabled={isBusy}>{updateState.isLoading ? "Saving…" : "Save changes"}</button><button className="button secondary" type="button" onClick={() => setEditingId(null)} disabled={isBusy}>Cancel</button></div>
                  </form>}
                </article>)}
              </div>}
          </div></section>
        </div>
      </div>
    </>
  );
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>;
}

function ProductFields({ draft, setDraft, errors, prefix }: {
  draft: ProductDraft;
  setDraft: (draft: ProductDraft) => void;
  errors: FormErrors;
  prefix: string;
}) {
  const set = (key: keyof ProductDraft, value: string) => setDraft({ ...draft, [key]: value });
  return <>
    <div className="field"><label htmlFor={`${prefix}-name`}>Name</label><input id={`${prefix}-name`} maxLength={120} value={draft.name} onChange={(event) => set("name", event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? `${prefix}-name-error` : undefined} />{errors.name && <span className="field-error" id={`${prefix}-name-error`}>{errors.name}</span>}</div>
    <div className="field"><label htmlFor={`${prefix}-description`}>Description</label><textarea id={`${prefix}-description`} maxLength={1000} rows={3} value={draft.description} onChange={(event) => set("description", event.target.value)} aria-invalid={Boolean(errors.description)} />{errors.description && <span className="field-error">{errors.description}</span>}</div>
    <div className="field"><label htmlFor={`${prefix}-price`}>Price</label><input id={`${prefix}-price`} type="number" min="0.01" step="0.01" value={draft.price} onChange={(event) => set("price", event.target.value)} aria-invalid={Boolean(errors.price)} />{errors.price && <span className="field-error">{errors.price}</span>}</div>
    <div className="field"><label htmlFor={`${prefix}-image-url`}>Image URL</label><input id={`${prefix}-image-url`} type="url" maxLength={2048} value={draft.imageUrl} onChange={(event) => set("imageUrl", event.target.value)} aria-invalid={Boolean(errors.imageUrl)} />{errors.imageUrl && <span className="field-error">{errors.imageUrl}</span>}</div>
  </>;
}
