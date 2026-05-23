"use client";

import { useState } from "react";
import { ShoppingCart, Tag, Package } from "lucide-react";
import { StockBadge } from "./StockBadge";
import { ReserveDialog } from "./ReserveDialog";
import { formatPrice } from "@/lib/utils";

export interface StockLevelData {
  warehouseId: string;
  warehouseName: string;
  warehouseLocation: string | null;
  totalUnits: number;
  reservedUnits: number;
  availableStock: number;
}

export interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  sku: string;
  stockLevels: StockLevelData[];
}

interface ProductCardProps {
  product: ProductData;
  onReserved?: () => void;
}

export function ProductCard({ product, onReserved }: ProductCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const totalAvailable = product.stockLevels.reduce(
    (sum, sl) => sum + sl.availableStock,
    0
  );

  const hasAnyStock = totalAvailable > 0;

  return (
    <>
      <div className="glass-card group rounded-xl overflow-hidden transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 animate-fade-in">
        {/* Product Image Area */}
        <div className="relative h-44 bg-gradient-to-br from-secondary/80 to-muted flex items-center justify-center overflow-hidden">
          {product.imageUrl && !imageError ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <Package className="h-16 w-16 text-muted-foreground/30 group-hover:text-primary/20 transition-colors duration-500 group-hover:scale-110 transform" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent z-10" />

          {/* SKU badge */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 rounded-full bg-background/70 backdrop-blur-sm px-2.5 py-1 border border-border/50">
            <Tag className="h-3 w-3 text-muted-foreground" />
            <span className="text-[11px] font-mono font-medium text-muted-foreground">
              {product.sku}
            </span>
          </div>

          {/* Total stock indicator */}
          <div className="absolute bottom-3 left-3 z-20">
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                totalAvailable === 0
                  ? "stock-badge-out"
                  : totalAvailable <= 5
                  ? "stock-badge-low"
                  : "stock-badge-high"
              }`}
            >
              {totalAvailable === 0
                ? "Out of Stock"
                : `${totalAvailable} total units`}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Header */}
          <div>
            <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {product.name}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2 min-h-[2.5rem]">
              {product.description}
            </p>
          </div>

          {/* Price */}
          <div className="text-xl font-bold text-foreground">
            {formatPrice(product.price)}
          </div>

          {/* Stock per warehouse */}
          <div className="space-y-1.5 pt-2 border-t border-border/50">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              Stock by Warehouse
            </span>
            {product.stockLevels.map((sl) => (
              <StockBadge
                key={sl.warehouseId}
                available={sl.availableStock}
                warehouseName={sl.warehouseName}
              />
            ))}
          </div>

          {/* Reserve button */}
          <button
            onClick={() => setDialogOpen(true)}
            disabled={!hasAnyStock}
            className={`w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
              hasAnyStock
                ? "bg-primary text-primary-foreground hover:brightness-110 active:scale-[0.98] shadow-lg shadow-primary/20"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            {hasAnyStock ? "Reserve" : "Out of Stock"}
          </button>
        </div>
      </div>

      <ReserveDialog
        product={product}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onReserved={onReserved}
      />
    </>
  );
}
