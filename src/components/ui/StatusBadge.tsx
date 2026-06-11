import { STATUS_META, type SaleStatus } from "@/lib/domain/status";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: SaleStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        meta.badgeClass
      )}
    >
      {meta.label}
    </span>
  );
}
