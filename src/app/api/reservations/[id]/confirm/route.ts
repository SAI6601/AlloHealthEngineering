import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getIdempotentResponse, setIdempotentResponse } from "@/lib/idempotency";
import { Prisma } from "@prisma/client";

/**
 * POST /api/reservations/[id]/confirm
 *
 * Confirm a reservation (payment succeeded).
 * - If reservation is PENDING and not expired → confirm it
 * - If reservation is expired → auto-release and return 410
 * - If already confirmed/released → return 409
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check idempotency
    const idempotencyKey = request.headers.get("idempotency-key");
    if (idempotencyKey) {
      const cached = await getIdempotentResponse(idempotencyKey);
      if (cached) {
        return NextResponse.json(cached.body, { status: cached.statusCode });
      }
    }

    const result = await prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const reservation = await tx.reservation.findUnique({
          where: { id },
          include: {
            product: { select: { name: true, sku: true, price: true } },
            warehouse: { select: { name: true, location: true } },
          },
        });

        if (!reservation) {
          return { error: "Reservation not found", status: 404 };
        }

        if (reservation.status === "CONFIRMED") {
          return { error: "Reservation already confirmed", status: 409 };
        }

        if (reservation.status === "RELEASED") {
          return { error: "Reservation already released/cancelled", status: 409 };
        }

        // Check if expired
        if (new Date() > reservation.expiresAt) {
          // Auto-release the expired reservation
          await tx.stockLevel.update({
            where: {
              productId_warehouseId: {
                productId: reservation.productId,
                warehouseId: reservation.warehouseId,
              },
            },
            data: {
              reservedUnits: { decrement: reservation.quantity },
            },
          });

          const released = await tx.reservation.update({
            where: { id },
            data: { status: "RELEASED" },
            include: {
              product: { select: { name: true, sku: true, price: true } },
              warehouse: { select: { name: true, location: true } },
            },
          });

          return {
            error: "Reservation has expired",
            reservation: released,
            status: 410,
          };
        }

        // Confirm: decrement totalUnits (stock is sold) and reserved
        await tx.stockLevel.update({
          where: {
            productId_warehouseId: {
              productId: reservation.productId,
              warehouseId: reservation.warehouseId,
            },
          },
          data: {
            totalUnits: { decrement: reservation.quantity },
            reservedUnits: { decrement: reservation.quantity },
          },
        });

        const confirmed = await tx.reservation.update({
          where: { id },
          data: { status: "CONFIRMED" },
          include: {
            product: { select: { name: true, sku: true, price: true } },
            warehouse: { select: { name: true, location: true } },
          },
        });

        return { reservation: confirmed, status: 200 };
      },
      { timeout: 10000 }
    );

    if ("error" in result && result.status !== 410) {
      if (idempotencyKey) {
        await setIdempotentResponse(idempotencyKey, result.status, {
          error: result.error,
        });
      }
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    if (result.status === 410) {
      const body = {
        error: result.error,
        reservation: result.reservation,
      };
      if (idempotencyKey) {
        await setIdempotentResponse(idempotencyKey, 410, body);
      }
      return NextResponse.json(body, { status: 410 });
    }

    if (idempotencyKey) {
      await setIdempotentResponse(idempotencyKey, 200, result.reservation);
    }
    return NextResponse.json(result.reservation, { status: 200 });
  } catch (error) {
    console.error("Error confirming reservation:", error);
    return NextResponse.json(
      { error: "Failed to confirm reservation" },
      { status: 500 }
    );
  }
}
