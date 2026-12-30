import { FormEvent, useState } from "react";
import {
  useCreateCustomerMutation,
  useDeleteCustomerMutation,
  useGetCustomersQuery,
  useLazyGetCustomerQuery,
  useUpdateCustomerMutation,
} from "../api";
import type { Customer } from "../types";
import { Alert, isNotFound, requestError, validateCustomer, type CustomerDraft, type FormErrors } from "../ui";

const blankCustomer: CustomerDraft = { name: "", email: "", shippingAddress: "" };

export function CustomersPage() {
  const { data: customers = [], isLoading, isFetching, refetch, error: loadError } = useGetCustomersQuery();
  const [createCustomer, createState] = useCreateCustomerMutation();
  const [updateCustomer, updateState] = useUpdateCustomerMutation();
  const [deleteCustomer, deleteState] = useDeleteCustomerMutation();
  const [getCustomer] = useLazyGetCustomerQuery();
  const [draft, setDraft] = useState<CustomerDraft>(blankCustomer);
  const [editDraft, setEditDraft] = useState<CustomerDraft>(blankCustomer);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [lookupId, setLookupId] = useState("1");
  const [errors, setErrors] = useState<FormErrors>({});
  const [editErrors, setEditErrors] = useState<FormErrors>({});
  const [lookupError, setLookupError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const isBusy = createState.isLoading || updateState.isLoading || deleteState.isLoading;

  async function submitNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateCustomer(draft);
    setErrors(validation);
    if (Object.keys(validation).length) return;
    setErrorMessage(""); setStatusMessage("");
    try {
      const created = await createCustomer(draft).unwrap();
      setDraft(blankCustomer);
      setStatusMessage(`Created customer '${created.name}' (ID ${created.id}).`);
    } catch (error) {
      setErrorMessage(requestError(error, "Could not create the customer"));
    }
  }

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = Number(lookupId);
    if (!Number.isInteger(id) || id < 1) { setSelected(null); setLookupError("Enter a customer ID greater than zero."); return; }
    setSelected(null); setLookupError(""); setErrorMessage(""); setStatusMessage("");
    try {
      setSelected(await getCustomer(id).unwrap());
    } catch (error) {
      setLookupError(isNotFound(error) ? `No customer was found with ID ${id}.` : requestError(error, "Could not retrieve the customer"));
    }
  }

  function beginEdit(customer: Customer) {
    setEditingId(customer.id);
    setEditDraft({ name: customer.name, email: customer.email, shippingAddress: customer.shippingAddress });
    setEditErrors({}); setErrorMessage(""); setStatusMessage("");
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId === null) return;
    const validation = validateCustomer(editDraft);
    setEditErrors(validation);
    if (Object.keys(validation).length) return;
    const id = editingId;
    setErrorMessage(""); setStatusMessage("");
    try {
      await updateCustomer({ id, ...editDraft }).unwrap();
      setEditingId(null);
      setStatusMessage(`Updated customer '${editDraft.name}' (ID ${id}).`);
      if (selected?.id === id) setSelected({ ...selected, ...editDraft });
    } catch (error) {
      setErrorMessage(isNotFound(error) ? `No customer was found with ID ${id}.` : requestError(error, "Could not update the customer"));
    }
  }

  async function removeCustomer(id: number) {
    setErrorMessage(""); setStatusMessage("");
    try {
      await deleteCustomer(id).unwrap();
      setStatusMessage(`Deleted customer ${id}.`);
      if (selected?.id === id) setSelected(null);
      if (editingId === id) setEditingId(null);
    } catch (error) {
      setErrorMessage(isNotFound(error) ? `No customer was found with ID ${id}.` : requestError(error, "Could not delete the customer"));
    }
  }

  return <>
    <div className="page-heading"><span className="eyebrow">CUSTOMER DIRECTORY</span><h1>Customers</h1><p>Manage customer contact and shipping details.</p></div>
    {errorMessage && <Alert kind="error">{errorMessage}</Alert>}
    {loadError && <Alert kind="error">{requestError(loadError, "Could not load customers from the customer service")}</Alert>}
    {statusMessage && <Alert kind="success">{statusMessage}</Alert>}
    <div className="columns">
      <section className="card"><div className="card-body"><h2>Create a customer</h2><form onSubmit={submitNew} noValidate><CustomerFields draft={draft} setDraft={setDraft} errors={errors} prefix="new-customer" /><button className="button primary" disabled={isBusy}>{createState.isLoading ? "Creating…" : "Create customer"}</button></form></div></section>
      <div className="stack">
        <section className="card"><div className="card-body"><h2>Get a customer</h2><form className="inline-form" onSubmit={lookup} noValidate><label className="sr-only" htmlFor="customer-lookup-id">Customer ID</label><input id="customer-lookup-id" type="number" min="1" value={lookupId} onChange={(event) => setLookupId(event.target.value)} /><button className="button outline" disabled={isBusy}>Get customer</button></form>{lookupError && <p className="field-error" role="alert">{lookupError}</p>}{selected && <div className="selection-result"><h3>{selected.name} <small>#{selected.id}</small></h3><p>{selected.email}</p><p>{selected.shippingAddress}</p></div>}</div></section>
        <section className="card"><div className="card-body">
          <div className="section-title"><h2>All customers</h2><button className="button small secondary" onClick={() => void refetch()} disabled={isBusy || isFetching}>Refresh</button></div>
          {isLoading ? <p role="status">Loading customers...</p> : customers.length === 0 ? <p className="muted">No customers found.</p> :
            <div className="list">{customers.map((customer) => <article className="list-item" key={customer.id}>
              <div className="item-head"><div><h3>{customer.name} <small>#{customer.id}</small></h3><p>{customer.email}</p><p>{customer.shippingAddress}</p></div><div className="button-row"><button className="button small outline" onClick={() => beginEdit(customer)} disabled={isBusy}>Edit</button><button className="button small danger-outline" onClick={() => void removeCustomer(customer.id)} disabled={isBusy}>Delete</button></div></div>
              {editingId === customer.id && <form className="edit-form" onSubmit={saveEdit} noValidate><CustomerFields draft={editDraft} setDraft={setEditDraft} errors={editErrors} prefix={`edit-customer-${customer.id}`} /><div className="button-row"><button className="button primary" disabled={isBusy}>{updateState.isLoading ? "Saving…" : "Save changes"}</button><button className="button secondary" type="button" onClick={() => setEditingId(null)} disabled={isBusy}>Cancel</button></div></form>}
            </article>)}</div>}
        </div></section>
      </div>
    </div>
  </>;
}

function CustomerFields({ draft, setDraft, errors, prefix }: {
  draft: CustomerDraft;
  setDraft: (draft: CustomerDraft) => void;
  errors: FormErrors;
  prefix: string;
}) {
  const set = (key: keyof CustomerDraft, value: string) => setDraft({ ...draft, [key]: value });
  return <>
    <div className="field"><label htmlFor={`${prefix}-name`}>Name</label><input id={`${prefix}-name`} maxLength={120} value={draft.name} onChange={(event) => set("name", event.target.value)} aria-invalid={Boolean(errors.name)} />{errors.name && <span className="field-error">{errors.name}</span>}</div>
    <div className="field"><label htmlFor={`${prefix}-email`}>Email</label><input id={`${prefix}-email`} type="email" maxLength={254} value={draft.email} onChange={(event) => set("email", event.target.value)} aria-invalid={Boolean(errors.email)} />{errors.email && <span className="field-error">{errors.email}</span>}</div>
    <div className="field"><label htmlFor={`${prefix}-address`}>Shipping address</label><textarea id={`${prefix}-address`} maxLength={500} rows={3} value={draft.shippingAddress} onChange={(event) => set("shippingAddress", event.target.value)} aria-invalid={Boolean(errors.shippingAddress)} />{errors.shippingAddress && <span className="field-error">{errors.shippingAddress}</span>}</div>
  </>;
}
