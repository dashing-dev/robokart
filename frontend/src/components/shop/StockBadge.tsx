import { Badge } from "@/components/ui/Badge";
import { stockLabel } from "@/lib/shop/stock";

/** Text label for availability (never colour alone). */
export function StockBadge({ status }: { status: string }) {
  return (
    <Badge tone={status === "out_of_stock" ? "signal" : "neutral"}>{stockLabel(status)}</Badge>
  );
}
