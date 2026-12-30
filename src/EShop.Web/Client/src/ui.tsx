import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { ReactNode } from "react";

export function Alert({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return <div className={`alert alert-${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}

export function requestError(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "status" in error) {
    const apiError = error as FetchBaseQueryError;
    if (typeof apiError.data === "object" && apiError.data !== null && "message" in apiError.data) {
      const { message } = apiError.data;
      if (typeof message === "string" && message.length > 0) return `${fallback}: ${message}`;
    }
    if (typeof apiError.status === "number") return `${fallback} (HTTP ${apiError.status}).`;
    if (typeof apiError.error === "string") return `${fallback}: ${apiError.error}`;
  }
  if (error instanceof Error && error.message) return `${fallback}: ${error.message}`;
  return fallback;
}

export function isNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "status" in error
    && (error as FetchBaseQueryError).status === 404;
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(value);
}

export interface ProductDraft {
  name: string;
  description: string;
  price: string;
  imageUrl: string;
}

export interface CustomerDraft {
  name: string;
  email: string;
  shippingAddress: string;
}

export interface FormErrors {
  name?: string;
  description?: string;
  price?: string;
  imageUrl?: string;
  email?: string;
  shippingAddress?: string;
}

export function validateProduct(value: ProductDraft): FormErrors {
  const errors: FormErrors = {};
  if (!value.name.trim()) errors.name = "Name is required.";
  else if (value.name.length > 120) errors.name = "Name must be 120 characters or fewer.";
  if (!value.description.trim()) errors.description = "Description is required.";
  else if (value.description.length > 1000) errors.description = "Description must be 1000 characters or fewer.";
  const price = Number(value.price);
  if (!value.price || !Number.isFinite(price) || price < 0.01 || price > 999999999) {
    errors.price = "Price must be between 0.01 and 999999999.";
  }
  if (!value.imageUrl.trim()) errors.imageUrl = "Image URL is required.";
  else {
    try {
      const url = new URL(value.imageUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") errors.imageUrl = "Enter a valid URL.";
    } catch {
      errors.imageUrl = "Enter a valid URL.";
    }
  }
  return errors;
}

export function validateCustomer(value: CustomerDraft): FormErrors {
  const errors: FormErrors = {};
  if (!value.name.trim()) errors.name = "Name is required.";
  else if (value.name.length > 120) errors.name = "Name must be 120 characters or fewer.";
  if (!value.email.trim()) errors.email = "Email is required.";
  else if (value.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) {
    errors.email = "Enter a valid email address (254 characters maximum).";
  }
  if (!value.shippingAddress.trim()) errors.shippingAddress = "Shipping address is required.";
  else if (value.shippingAddress.length > 500) errors.shippingAddress = "Shipping address must be 500 characters or fewer.";
  return errors;
}

export function validateCheckout(value: CustomerDraft): FormErrors {
  const errors = validateCustomer(value);
  if (value.name.length > 120) errors.name = "Name must be 120 characters or fewer.";
  return errors;
}
