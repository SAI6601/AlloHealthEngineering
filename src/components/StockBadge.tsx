"use client";

interface StockBadgeProps {
  available: number;
  warehouseName: string;
}

export function StockBadge({ available, warehouseName }: StockBadgeProps) {
  const getBadgeClass = () => {
    if (available === 0) return "stock-badge-out";
    if (available <= 3) return "stock-badge-low";
    if (available <= 10) return "stock-badge-medium";
    return "stock-badge-high";
  };

  const getLabel = () => {
    if (available === 0) return "Out of stock";
    return `${available} available`;
  };

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground truncate max-w-[120px]">
        {warehouseName}
      </span>
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeClass()}`}
      >
        {getLabel()}
      </span>
    </div>
  );
}
