import { prisma } from "./prisma";
import { Prisma } from "@prisma/client";

/**
 * Releases all expired PENDING reservations.
 * Uses a transaction to atomically:
 *   1. Find expired PENDING reservations
 *   2. Decrement reservedUnits on the corresponding StockLevel rows
 *   3. Update reservation status to RELEASED
 *
 * This function is called:
 *   - Lazily on product listing reads (to ensure accurate stock counts)
 *   - Periodically via the /api/cron/expire-reservations endpoint
 */
export async function releaseExpiredReservations(): Promise<number> {
  const now = new Date();

  // Find all expired pending reservations
  const expiredReservations = await prisma.reservation.findMany({
    where: {
      status: "PENDING",
      expiresAt: { lt: now },
    },
  });

  if (expiredReservations.length === 0) return 0;

  // Release each one in a transaction
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    for (const reservation of expiredReservations) {
      // Decrement reserved units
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

      // Mark as released
      await tx.reservation.update({
        where: { id: reservation.id },
        data: { status: "RELEASED" },
      });
    }
  });

  return expiredReservations.length;
}
