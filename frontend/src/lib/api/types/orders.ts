export type PaymentMethod = "qr_payment" | "bank_transfer";

export interface OrderRequest {
  items: { product_id: string; variant_id?: string; quantity: number }[];
  customer: { name: string; email: string; phone: string };
  delivery_address: {
    address_line: string;
    city: string;
    district: string;
    province: string;
    notes: string;
  };
  payment_method: PaymentMethod;
  coupon_code?: string;
}

export type OrderReceipt = Record<string, unknown> & {
  id?: string | number;
  order_number?: string;
  status?: string;
  payment_status?: string;
  grand_total?: string;
  currency?: string;
};
