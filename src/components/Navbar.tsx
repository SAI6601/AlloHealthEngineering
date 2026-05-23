"use client";

import Link from "next/link";
import { Package, Warehouse } from "lucide-react";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 h-16 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 border border-primary/20 group-hover:bg-primary/20 transition-colors">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Allo Inventory
            </span>
            <span className="text-[10px] text-muted-foreground -mt-1 tracking-wider uppercase">
              Reservation System
            </span>
          </div>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <Package className="h-4 w-4" />
            Products
          </Link>
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground">
            <Warehouse className="h-4 w-4" />
            <span className="hidden sm:inline">Multi-Warehouse</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
