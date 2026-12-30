export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  shippingAddress: string;
}

export interface CustomerRequest {
  name: string;
  email: string;
  shippingAddress: string;
}

export interface CreateOrderRequest extends CustomerRequest {
  items: Array<{ productId: number; quantity: number }>;
}

export interface OrderLine {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  customerName: string;
  email: string;
  shippingAddress: string;
  items: OrderLine[];
  total: number;
  createdAtUtc: string;
  status: string;
}
