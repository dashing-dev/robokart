import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/account/OrdersView";
import { isValidId } from "@/lib/account/labels";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidId(id)) notFound();
  return <OrderDetail id={id} />;
}
