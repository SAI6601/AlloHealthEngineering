import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/**
 * POST /api/reservations/[id]/release
 *
 * Release a reservation early (payment failed or user cancelled).
 * Returns reserved units back to available stock.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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

        if (reservation.status !== "PENDING") {
          return {
            error: `Cannot release reservation with status: ${reservation.status}`,
            status: 409,
          };
        }

        // Release: decrement reserved units (stock goes back to available)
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

        return { reservation: released, status: 200 };
      },
      { timeout: 10000 }
    );

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result.reservation, { status: 200 });
  } catch (error) {
    console.error("Error releasing reservation:", error);
    return NextResponse.json(
      { error: "Failed to release reservation" },
      { status: 500 }
    );
  }
}
