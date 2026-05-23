"use client";

import { useEffect, useState, useCallback } from "react";
import { ProductCard, ProductData } from "@/components/ProductCard";
import { RefreshCw, Package, Search } from "lucide-react";

export default function HomePage() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products");
      if (!res.ok) throw new Error("Failed to fetch products");
      const data = await res.json();
      setProducts(data);
      setError(null);
    } catch {
      setError("Failed to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();

    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchProducts, 5000);
    return () => clearInterval(interval);
  }, [fetchProducts]);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <div className="mb-10 animate-fade-in">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
            Product Catalog
          </h1>
        </div>
        <p className="text-muted-foreground max-w-2xl">
          Browse our multi-warehouse inventory. Reserve units to hold them for 10
          minutes while you complete your purchase. Stock updates in real-time.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8 animate-fade-in" style={{ animationDelay: "100ms" }}>
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search products by name, SKU, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 rounded-lg border border-border bg-secondary/30 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
          />
        </div>

        {/* Refresh */}
        <button
          onClick={fetchProducts}
          className="flex items-center gap-2 h-10 rounded-lg px-4 border border-border bg-secondary/30 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="glass-card rounded-xl overflow-hidden animate-fade-in"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="h-44 skeleton" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 rounded skeleton" />
                <div className="h-4 w-full rounded skeleton" />
                <div className="h-4 w-1/2 rounded skeleton" />
                <div className="h-8 w-1/3 rounded skeleton mt-4" />
                <div className="space-y-2 pt-3">
                  <div className="h-3 w-full rounded skeleton" />
                  <div className="h-3 w-full rounded skeleton" />
                  <div className="h-3 w-full rounded skeleton" />
                </div>
                <div className="h-10 w-full rounded-lg skeleton mt-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
          <div className="h-16 w-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
            <Package className="h-8 w-8 text-destructive" />
          </div>
          <p className="text-lg font-medium text-foreground mb-2">
            Failed to load products
          </p>
          <p className="text-sm text-muted-foreground mb-6">{error}</p>
          <button
            onClick={fetchProducts}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium bg-primary text-primary-foreground hover:brightness-110 transition-all"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      )}

      {/* Product Grid */}
      {!loading && !error && (
        <>
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
              <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg font-medium text-foreground mb-2">
                No products found
              </p>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? "Try adjusting your search query"
                  : "No products available at the moment"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product, i) => (
                <div
                  key={product.id}
                  style={{ animationDelay: `${i * 80}ms` }}
                  className="animate-slide-up"
                >
                  <ProductCard
                    product={product}
                    onReserved={fetchProducts}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Stock refresh indicator */}
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground/50">
            <div className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            Stock data refreshes every 5 seconds
          </div>
        </>
      )}
    </div>
  );
}
