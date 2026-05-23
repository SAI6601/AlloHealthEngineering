import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await prisma.reservation.deleteMany();
  await prisma.stockLevel.deleteMany();
  await prisma.product.deleteMany();
  await prisma.warehouse.deleteMany();

  // Create warehouses
  const warehouses = await Promise.all([
    prisma.warehouse.create({
      data: {
        name: "Mumbai Central",
        location: "Mumbai, Maharashtra",
      },
    }),
    prisma.warehouse.create({
      data: {
        name: "Bangalore HSR",
        location: "HSR Layout, Bangalore",
      },
    }),
    prisma.warehouse.create({
      data: {
        name: "Delhi NCR",
        location: "Gurugram, Haryana",
      },
    }),
  ]);

  console.log(`✅ Created ${warehouses.length} warehouses`);

  // Create products
  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: "Wireless Earbuds Pro",
        description:
          "Premium noise-cancelling wireless earbuds with 30-hour battery life and hi-res audio support.",
        price: 4999.0,
        sku: "WEP-001",
        imageUrl: "/products/earbuds.svg",
      },
    }),
    prisma.product.create({
      data: {
        name: "USB-C Docking Hub",
        description:
          "12-in-1 USB-C hub with dual HDMI, ethernet, SD card reader, and 100W PD charging.",
        price: 3499.0,
        sku: "UCH-002",
        imageUrl: "/products/hub.svg",
      },
    }),
    prisma.product.create({
      data: {
        name: "Mechanical Keyboard",
        description:
          "Hot-swappable mechanical keyboard with RGB backlighting, gasket-mount design, and PBT keycaps.",
        price: 7999.0,
        sku: "MKB-003",
        imageUrl: "/products/keyboard.svg",
      },
    }),
    prisma.product.create({
      data: {
        name: "Portable Monitor 15.6\"",
        description:
          "Ultra-slim 1080p IPS portable monitor with USB-C and mini-HDMI connectivity. Perfect for remote work.",
        price: 12999.0,
        sku: "PMN-004",
        imageUrl: "/products/monitor.svg",
      },
    }),
    prisma.product.create({
      data: {
        name: "Smart Fitness Watch",
        description:
          "Advanced fitness tracker with AMOLED display, SpO2 monitoring, GPS, and 14-day battery life.",
        price: 8999.0,
        sku: "SFW-005",
        imageUrl: "/products/watch.svg",
      },
    }),
  ]);

  console.log(`✅ Created ${products.length} products`);

  // Create stock levels with varying quantities
  // Some deliberately low to test edge cases
  const stockData = [
    // Wireless Earbuds Pro
    { productIdx: 0, warehouseIdx: 0, total: 25, reserved: 0 },
    { productIdx: 0, warehouseIdx: 1, total: 15, reserved: 0 },
    { productIdx: 0, warehouseIdx: 2, total: 10, reserved: 0 },
    // USB-C Docking Hub
    { productIdx: 1, warehouseIdx: 0, total: 8, reserved: 0 },
    { productIdx: 1, warehouseIdx: 1, total: 3, reserved: 0 },
    { productIdx: 1, warehouseIdx: 2, total: 12, reserved: 0 },
    // Mechanical Keyboard
    { productIdx: 2, warehouseIdx: 0, total: 5, reserved: 0 },
    { productIdx: 2, warehouseIdx: 1, total: 20, reserved: 0 },
    { productIdx: 2, warehouseIdx: 2, total: 2, reserved: 0 }, // Low stock!
    // Portable Monitor
    { productIdx: 3, warehouseIdx: 0, total: 1, reserved: 0 }, // Very low!
    { productIdx: 3, warehouseIdx: 1, total: 7, reserved: 0 },
    { productIdx: 3, warehouseIdx: 2, total: 4, reserved: 0 },
    // Smart Fitness Watch
    { productIdx: 4, warehouseIdx: 0, total: 30, reserved: 0 },
    { productIdx: 4, warehouseIdx: 1, total: 1, reserved: 0 }, // Very low!
    { productIdx: 4, warehouseIdx: 2, total: 18, reserved: 0 },
  ];

  await Promise.all(
    stockData.map((s) =>
      prisma.stockLevel.create({
        data: {
          productId: products[s.productIdx].id,
          warehouseId: warehouses[s.warehouseIdx].id,
          totalUnits: s.total,
          reservedUnits: s.reserved,
        },
      })
    )
  );

  console.log(`✅ Created ${stockData.length} stock level records`);
  console.log("\n🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
