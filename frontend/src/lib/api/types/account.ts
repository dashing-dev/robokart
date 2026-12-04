import type { MoneyString } from "./common";

// UNVERIFIED (API_CONTRACT R23): /me/orders/ and the /me/* academy endpoints are in the brief's
// endpoint map without payloads. These are the FRONTEND's minimal proposals. The UI renders only
// fields that are present and never shows guardian, contact or internal fields (brief §5.2).

export interface OrderLine {
  product_name: string;
  quantity: number;
  /** Price snapshot taken when the order was placed (brief §11). */
  unit_price: MoneyString;
  line_total: MoneyString;
}

export interface MyOrder {
  id: string;
  order_number: string;
  status: string;
  payment_status: string | null;
  created_at: string;
  total: MoneyString;
  currency: string;
  items: OrderLine[];
}

export interface MyProfile {
  display_name: string;
  email: string | null;
}

export interface MyEnrollment {
  id: string;
  program_title: string;
  status: string;
  enrolled_at: string | null;
}

export interface MyBatch {
  id: string;
  name: string;
  program_title: string;
  starts_on: string | null;
  ends_on: string | null;
  schedule: string;
  instructor: string | null;
}

export interface MyAttendance {
  id: string;
  batch_name: string;
  date: string;
  status: string; // e.g. present | absent | late (values unconfirmed)
}
