"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Warehouse, Package, Minus, Plus } from "lucide-react";
import { ProductData } from "./ProductCard";
import { formatPrice } from "@/lib/utils";

interface ReserveDialogProps {
  product: ProductData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReserved?: () => void;
}

export function ReserveDialog({
  product,
  open,
  onOpenChange,
  onReserved,
}: ReserveDialogProps) {
  const router = useRouter();
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const selectedStock = product.stockLevels.find(
    (sl) => sl.warehouseId === selectedWarehouse
  );
  const maxQuantity = selectedStock?.availableStock ?? 0;
  const availableWarehouses = product.stockLevels.filter(
    (sl) => sl.availableStock > 0
  );

  const handleReserve = async () => {
    if (!selectedWarehouse || quantity < 1) return;

    setLoading(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          warehouseId: selectedWarehouse,
          quantity,
        }),
      });

      if (res.status === 409) {
        const data = await res.json();
        toast.error("Not enough stock", {
          description: data.error,
        });
        onReserved?.();
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to create reservation");
      }

      const reservation = await res.json();
      toast.success("Reservation created!", {
        description: `${quantity} × ${product.name} reserved for 10 minutes`,
      });

      onOpenChange(false);
      onReserved?.();
      router.push(`/reservation/${reservation.id}`);
    } catch {
      toast.error("Failed to create reservation", {
        description: "Please try again",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-md mx-4 glass-card rounded-2xl shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-6 pb-4 border-b border-border/50">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Reserve Units
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {product.name} • {formatPrice(product.price)}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Warehouse Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Select Warehouse
            </label>
            <div className="space-y-2">
              {availableWarehouses.map((sl) => (
                <button
                  key={sl.warehouseId}
                  onClick={() => {
                    setSelectedWarehouse(sl.warehouseId);
                    setQuantity(1);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-4 py-3 text-sm transition-all border ${
                    selectedWarehouse === sl.warehouseId
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-secondary/30 text-muted-foreground hover:border-muted-foreground/30 hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Warehouse className="h-4 w-4" />
                    <div className="text-left">
                      <div className="font-medium">{sl.warehouseName}</div>
                      {sl.warehouseLocation && (
                        <div className="text-xs text-muted-foreground">
                          {sl.warehouseLocation}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      sl.availableStock <= 3
                        ? "stock-badge-low"
                        : sl.availableStock <= 10
                        ? "stock-badge-medium"
                        : "stock-badge-high"
                    }`}
                  >
                    {sl.availableStock} avail.
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Selector */}
          {selectedWarehouse && (
            <div className="space-y-2 animate-fade-in">
              <label className="text-sm font-medium text-foreground">
                Quantity
              </label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary/50 text-foreground hover:bg-secondary disabled:opacity-30 transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setQuantity(Math.min(Math.max(1, val), maxQuantity));
                  }}
                  className="w-16 h-9 rounded-lg border border-border bg-input text-center text-sm font-mono font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  min={1}
                  max={maxQuantity}
                />
                <button
                  onClick={() =>
                    setQuantity(Math.min(maxQuantity, quantity + 1))
                  }
                  disabled={quantity >= maxQuantity}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary/50 text-foreground hover:bg-secondary disabled:opacity-30 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <span className="text-xs text-muted-foreground">
                  of {maxQuantity}
                </span>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between pt-3 border-t border-border/50">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">
                  {formatPrice(product.price * quantity)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 pt-4 border-t border-border/50 flex gap-3">
          <button
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-lg px-4 py-2.5 text-sm font-medium border border-border bg-secondary/50 text-foreground hover:bg-secondary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleReserve}
            disabled={!selectedWarehouse || quantity < 1 || loading}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold bg-primary text-primary-foreground hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary/20"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Reserving...
              </>
            ) : (
              "Reserve for 10 min"
            )}
          </button>
        </div>

        {/* Info note */}
        <div className="px-6 pb-4">
          <p className="text-[11px] text-muted-foreground/70 text-center">
            Units will be held for 10 minutes. If not confirmed, they'll be
            released automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
