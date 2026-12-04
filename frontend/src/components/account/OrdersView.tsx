"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/states/EmptyState";
import { getMyOrder, listMyOrders } from "@/lib/api/repositories/account";
import type { MyOrder } from "@/lib/api/types/account";
import { useResource } from "@/lib/api/useResource";
import { humanize } from "@/lib/account/labels";
import { formatDate } from "@/lib/format/date";
import { formatNpr } from "@/lib/format/money";
import { ResourceView } from "./ResourceView";

function OrderStatus({ order }: { order: MyOrder }) {
  return (
    <span className="flex flex-wrap gap-2">
      <Badge>{humanize(order.status)}</Badge>
      {order.payment_status ? <Badge>Payment: {humanize(order.payment_status)}</Badge> : null}
    </span>
  );
}

export function OrdersList() {
  const { state, reload } = useResource(listMyOrders);
  return (
    <>
      <h1 className="display-xl max-w-[20ch]">Your orders</h1>
      <div className="mt-8">
        <ResourceView state={state} reload={reload} errorTitle="We couldn't load your orders.">
          {(data) =>
            data.results.length === 0 ? (
              <EmptyState
                title="You haven't placed any orders yet."
                action={
                  <Button href="/shop" variant="secondary">
                    Browse the shop
                  </Button>
                }
              />
            ) : (
              <ul className="border-t-2 border-navy-900">
                {data.results.map((o) => (
                  <li key={o.id} className="border-b border-rule">
                    <Link
                      href={`/account/orders/${encodeURIComponent(o.id)}`}
                      className="block px-4 py-5 hover:bg-navy-50"
                    >
                      <span className="label-mono block text-muted">
                        {formatDate(o.created_at)} · {o.order_number}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono text-lg text-navy-900">
                          {formatNpr(o.total)}
                        </span>
                        <OrderStatus order={o} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          }
        </ResourceView>
      </div>
    </>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const { state, reload } = useResource(() => getMyOrder(id));
  return (
    <>
      <p className="mb-4">
        <Link
          href="/account/orders"
          className="text-[0.9375rem] font-medium text-navy-900 underline underline-offset-4"
        >
          All orders
        </Link>
      </p>
      <ResourceView
        state={state}
        reload={reload}
        errorTitle="We couldn't load this order."
        unavailableTitle="We couldn't find this order on your account."
      >
        {(o) => (
          <>
            <h1 className="display-xl max-w-[24ch]">Order {o.order_number}</h1>
            <p className="label-mono mt-4 text-muted">Placed {formatDate(o.created_at)}</p>
            <div className="mt-4">
              <OrderStatus order={o} />
            </div>
            <table className="mt-8 w-full max-w-3xl border-t-2 border-navy-900 text-left">
              <caption className="sr-only">Items in this order</caption>
              <thead>
                <tr className="label-mono text-muted">
                  <th scope="col" className="py-3 pr-4 font-normal">
                    Item
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">
                    Qty
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">
                    Price
                  </th>
                  <th scope="col" className="py-3 text-right font-normal">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((line, i) => (
                  <tr key={i} className="border-t border-rule">
                    <th scope="row" className="py-3 pr-4 font-medium text-navy-900">
                      {line.product_name}
                    </th>
                    <td className="py-3 pr-4 text-right font-mono">{line.quantity}</td>
                    <td className="py-3 pr-4 text-right font-mono">{formatNpr(line.unit_price)}</td>
                    <td className="py-3 text-right font-mono">{formatNpr(line.line_total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-navy-900">
                  <th scope="row" colSpan={3} className="py-3 pr-4 text-right">
                    Order total
                  </th>
                  <td className="py-3 text-right font-mono text-lg font-semibold text-navy-900">
                    {formatNpr(o.total)}
                  </td>
                </tr>
              </tfoot>
            </table>
            <p className="mt-4 max-w-[60ch] text-sm text-muted">
              Prices are the amounts recorded when the order was placed.
            </p>
          </>
        )}
      </ResourceView>
    </>
  );
}
