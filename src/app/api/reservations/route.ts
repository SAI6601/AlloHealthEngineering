import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createReservationSchema } from "@/schemas/reservation";
import { getIdempotentResponse, setIdempotentResponse } from "@/lib/idempotency";
import { Prisma } from "@prisma/client";

const RESERVATION_WINDOW_MINUTES = 10;

/**
 * POST /api/reservations
 *
 * Reserve units for a product/warehouse.
 * Uses SELECT ... FOR UPDATE inside a Prisma interactive transaction
 * to guarantee correctness under concurrency.
 *
 * Returns:
 *   201 — reservation created
 *   409 — not enough stock available
 *   422 — validation error
 */
export async function POST(request: NextRequest) {
  try {
    // Check idempotency key
    const idempotencyKey = request.headers.get("idempotency-key");
    if (idempotencyKey) {
      const cached = await getIdempotentResponse(idempotencyKey);
      if (cached) {
        return NextResponse.json(cached.body, { status: cached.statusCode });
      }
    }

    const body = await request.json();
    const parsed = createReservationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.format() },
        { status: 422 }
      );
    }

    const { productId, warehouseId, quantity } = parsed.data;

    // Use an interactive transaction with row-level locking
    // The timeout is generous to handle concurrent lock waits
    const result = await prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        // 1. Lock the stock row with SELECT ... FOR UPDATE
        //    This serializes concurrent access to the same product-warehouse stock
        const stockRows = await tx.$queryRaw<
          Array<{
            id: string;
            totalUnits: number;
            reservedUnits: number;
          }>
        >`
          SELECT id, "totalUnits", "reservedUnits"
          FROM "StockLevel"
          WHERE "productId" = ${productId}
            AND "warehouseId" = ${warehouseId}
          FOR UPDATE
        `;

        if (stockRows.length === 0) {
          return {
            error: "Stock record not found for this product/warehouse combination",
            status: 404,
          };
        }

        const stock = stockRows[0];
        const available = stock.totalUnits - stock.reservedUnits;

        // 2. Check availability
        if (available < quantity) {
          return {
            error: `Not enough stock available. Requested: ${quantity}, Available: ${available}`,
            status: 409,
          };
        }

        // 3. Increment reserved units
        await tx.stockLevel.update({
          where: {
            productId_warehouseId: { productId, warehouseId },
          },
          data: {
            reservedUnits: { increment: quantity },
          },
        });

        // 4. Create the reservation
        const expiresAt = new Date(
          Date.now() + RESERVATION_WINDOW_MINUTES * 60 * 1000
        );

        const reservation = await tx.reservation.create({
          data: {
            productId,
            warehouseId,
            quantity,
            expiresAt,
          },
          include: {
            product: { select: { name: true, sku: true, price: true } },
            warehouse: { select: { name: true, location: true } },
          },
        });

        return { reservation, status: 201 };
      },
      {
        isolationLevel: "Serializable", // Strongest isolation
        timeout: 10000, // 10 second timeout for lock waits
      }
    );

    if ("error" in result) {
      const responseBody = { error: result.error };
      if (idempotencyKey) {
        await setIdempotentResponse(idempotencyKey, result.status, responseBody);
      }
      return NextResponse.json(responseBody, { status: result.status });
    }

    const responseBody = result.reservation;
    if (idempotencyKey) {
      await setIdempotentResponse(idempotencyKey, 201, responseBody);
    }

    return NextResponse.json(responseBody, { status: 201 });
  } catch (error) {
    console.error("Error creating reservation:", error);
    return NextResponse.json(
      { error: "Failed to create reservation" },
      { status: 500 }
    );
  }
}
