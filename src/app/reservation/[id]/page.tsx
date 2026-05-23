"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Package,
  Warehouse,
  Hash,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { formatPrice } from "@/lib/utils";

interface ReservationData {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  status: "PENDING" | "CONFIRMED" | "RELEASED";
  expiresAt: string;
  createdAt: string;
  product: {
    name: string;
    sku: string;
    price: number;
    imageUrl: string | null;
  };
  warehouse: {
    name: string;
    location: string | null;
  };
}

export default function ReservationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [reservation, setReservation] = useState<ReservationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<
    "confirm" | "cancel" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const fetchReservation = useCallback(async () => {
    try {
      const res = await fetch(`/api/reservations/${id}`);
      if (res.status === 404) {
        setError("Reservation not found");
        return;
      }
      if (!res.ok) throw new Error("Failed to fetch reservation");
      const data = await res.json();
      setReservation(data);
      setError(null);
    } catch {
      setError("Failed to load reservation details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReservation();
  }, [fetchReservation]);

  const handleConfirm = async () => {
    setActionLoading("confirm");
    try {
      const res = await fetch(`/api/reservations/${id}/confirm`, {
        method: "POST",
      });

      if (res.status === 410) {
        const data = await res.json();
        toast.error("Reservation expired", {
          description: data.error,
          icon: <AlertTriangle className="h-4 w-4" />,
        });
        await fetchReservation();
        return;
      }

      if (res.status === 409) {
        const data = await res.json();
        toast.error("Cannot confirm", { description: data.error });
        return;
      }

      if (!res.ok) throw new Error("Failed to confirm");

      const data = await res.json();
      setReservation(data);
      toast.success("Purchase confirmed! 🎉", {
        description: "Your order has been placed successfully.",
      });
    } catch {
      toast.error("Failed to confirm reservation");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async () => {
    setActionLoading("cancel");
    try {
      const res = await fetch(`/api/reservations/${id}/release`, {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error("Cannot cancel", { description: data.error });
        return;
      }

      const data = await res.json();
      setReservation(data);
      toast.info("Reservation cancelled", {
        description: "Units have been released back to stock.",
      });
    } catch {
      toast.error("Failed to cancel reservation");
    } finally {
      setActionLoading(null);
    }
  };

  const handleExpired = () => {
    fetchReservation();
    toast.error("Reservation has expired!", {
      description: "Your reserved units have been released.",
      icon: <Clock className="h-4 w-4" />,
    });
  };

  // Loading
  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="animate-fade-in space-y-6">
          <div className="h-6 w-32 rounded skeleton" />
          <div className="glass-card rounded-2xl p-8 space-y-6">
            <div className="h-8 w-3/4 rounded skeleton" />
            <div className="h-4 w-1/2 rounded skeleton" />
            <div className="h-20 w-full rounded-xl skeleton" />
            <div className="h-12 w-full rounded-lg skeleton" />
          </div>
        </div>
      </div>
    );
  }

  // Error
  if (error || !reservation) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
          <div className="h-16 w-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
            <XCircle className="h-8 w-8 text-destructive" />
          </div>
          <p className="text-lg font-medium text-foreground mb-2">
            {error || "Reservation not found"}
          </p>
          <Link
            href="/"
            className="flex items-center gap-2 mt-4 rounded-lg px-4 py-2 text-sm font-medium bg-primary text-primary-foreground hover:brightness-110 transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Link>
        </div>
      </div>
    );
  }

  const isPending = reservation.status === "PENDING";
  const isConfirmed = reservation.status === "CONFIRMED";
  const isReleased = reservation.status === "RELEASED";

  const statusConfig = {
    PENDING: {
      icon: Clock,
      label: "Pending",
      color: "text-warning",
      bg: "bg-warning/10 border-warning/20",
      description: "Waiting for payment confirmation",
    },
    CONFIRMED: {
      icon: CheckCircle2,
      label: "Confirmed",
      color: "text-success",
      bg: "bg-success/10 border-success/20",
      description: "Payment confirmed, order placed",
    },
    RELEASED: {
      icon: XCircle,
      label: "Released",
      color: "text-muted-foreground",
      bg: "bg-muted border-border",
      description: "Reservation cancelled or expired",
    },
  };

  const status = statusConfig[reservation.status];
  const StatusIcon = status.icon;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      {/* Back */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8 animate-fade-in"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Products
      </Link>

      <div className="space-y-6">
        {/* Status Banner */}
        <div
          className={`rounded-xl border p-4 flex items-center gap-3 animate-fade-in ${status.bg}`}
        >
          <StatusIcon className={`h-6 w-6 ${status.color}`} />
          <div>
            <p className={`font-semibold ${status.color}`}>{status.label}</p>
            <p className="text-sm text-muted-foreground">
              {status.description}
            </p>
          </div>
        </div>

        {/* Main Card */}
        <div className="glass-card rounded-2xl overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="p-6 sm:p-8 border-b border-border/50">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
                <Package className="h-7 w-7 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                  {reservation.product.name}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Hash className="h-3.5 w-3.5" />
                    {reservation.product.sku}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Warehouse className="h-3.5 w-3.5" />
                    {reservation.warehouse.name}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Order details grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-secondary/30 p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                  Quantity
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {reservation.quantity}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/30 p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                  Total
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {formatPrice(reservation.product.price * reservation.quantity)}
                </p>
              </div>
            </div>

            {/* Countdown Timer */}
            {isPending && (
              <div className="rounded-xl bg-secondary/30 border border-border/50 p-5 animate-fade-in">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">
                  Time Remaining
                </p>
                <CountdownTimer
                  expiresAt={reservation.expiresAt}
                  onExpired={handleExpired}
                />
                <p className="text-xs text-muted-foreground mt-3">
                  Complete your purchase before the timer expires or your
                  reserved units will be released.
                </p>
              </div>
            )}

            {/* Reservation ID */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Reservation ID</span>
              <code className="text-xs font-mono bg-secondary/50 px-2 py-1 rounded text-muted-foreground">
                {reservation.id}
              </code>
            </div>

            {/* Created at */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Created</span>
              <span className="text-foreground">
                {new Date(reservation.createdAt).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          {isPending && (
            <div className="p-6 sm:p-8 pt-0 flex gap-3 animate-fade-in">
              <button
                onClick={handleCancel}
                disabled={actionLoading !== null}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium border border-border bg-secondary/50 text-foreground hover:bg-secondary disabled:opacity-50 transition-colors"
              >
                {actionLoading === "cancel" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    Cancel
                  </>
                )}
              </button>
              <button
                onClick={handleConfirm}
                disabled={actionLoading !== null}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold bg-primary text-primary-foreground hover:brightness-110 disabled:opacity-50 transition-all shadow-lg shadow-primary/20 animate-pulse-glow"
              >
                {actionLoading === "confirm" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Purchase
                  </>
                )}
              </button>
            </div>
          )}

          {/* Final state message */}
          {(isConfirmed || isReleased) && (
            <div className="p-6 sm:p-8 pt-0 animate-fade-in">
              <Link
                href="/"
                className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium bg-primary text-primary-foreground hover:brightness-110 transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                Browse More Products
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
