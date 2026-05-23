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
        imageUrl: "/products/earbuds.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "USB-C Docking Hub",
        description:
          "12-in-1 USB-C hub with dual HDMI, ethernet, SD card reader, and 100W PD charging.",
        price: 3499.0,
        sku: "UCH-002",
        imageUrl: "/products/hub.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Mechanical Keyboard",
        description:
          "Hot-swappable mechanical keyboard with RGB backlighting, gasket-mount design, and PBT keycaps.",
        price: 7999.0,
        sku: "MKB-003",
        imageUrl: "/products/keyboard.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Portable Monitor 15.6\"",
        description:
          "Ultra-slim 1080p IPS portable monitor with USB-C and mini-HDMI connectivity. Perfect for remote work.",
        price: 12999.0,
        sku: "PMN-004",
        imageUrl: "/products/monitor.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Smart Fitness Watch",
        description:
          "Advanced fitness tracker with AMOLED display, SpO2 monitoring, GPS, and 14-day battery life.",
        price: 8999.0,
        sku: "SFW-005",
        imageUrl: "/products/watch.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Wireless Headphones ANC",
        description:
          "Premium over-ear wireless headphones with active noise cancelling, 40-hour battery life, and high-res audio.",
        price: 14999.0,
        sku: "WHP-006",
        imageUrl: "/products/headphones.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Ergonomic Wireless Mouse",
        description:
          "High-precision ergonomic wireless mouse with comfortable vertical design and customizable buttons.",
        price: 2499.0,
        sku: "EOM-007",
        imageUrl: "/products/mouse.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Ultra-HD 4K Webcam",
        description:
          "Professional 4K streaming webcam with autofocussing lens, dual microphones, and privacy cover.",
        price: 5999.0,
        sku: "UWC-008",
        imageUrl: "/products/webcam.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "RGB Desk Light Bar",
        description:
          "Smart RGB ambient light bar with dynamic music sync, app control, and multiple color scenes.",
        price: 1999.0,
        sku: "DLB-009",
        imageUrl: "/products/lightbar.png",
      },
    }),
    prisma.product.create({
      data: {
        name: "Fast Wireless Charger 3-in-1",
        description:
          "Sleek 3-in-1 fast wireless charging stand for your smartphone, smartwatch, and earbud case.",
        price: 2999.0,
        sku: "FWC-010",
        imageUrl: "/products/charger.png",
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
    // Wireless Headphones ANC
    { productIdx: 5, warehouseIdx: 0, total: 12, reserved: 0 },
    { productIdx: 5, warehouseIdx: 1, total: 8, reserved: 0 },
    { productIdx: 5, warehouseIdx: 2, total: 15, reserved: 0 },
    // Ergonomic Wireless Mouse
    { productIdx: 6, warehouseIdx: 0, total: 40, reserved: 0 },
    { productIdx: 6, warehouseIdx: 1, total: 25, reserved: 0 },
    { productIdx: 6, warehouseIdx: 2, total: 30, reserved: 0 },
    // Ultra-HD 4K Webcam
    { productIdx: 7, warehouseIdx: 0, total: 6, reserved: 0 },
    { productIdx: 7, warehouseIdx: 1, total: 14, reserved: 0 },
    { productIdx: 7, warehouseIdx: 2, total: 3, reserved: 0 }, // Low stock!
    // RGB Desk Light Bar
    { productIdx: 8, warehouseIdx: 0, total: 18, reserved: 0 },
    { productIdx: 8, warehouseIdx: 1, total: 22, reserved: 0 },
    { productIdx: 8, warehouseIdx: 2, total: 5, reserved: 0 },
    // Fast Wireless Charger 3-in-1
    { productIdx: 9, warehouseIdx: 0, total: 15, reserved: 0 },
    { productIdx: 9, warehouseIdx: 1, total: 9, reserved: 0 },
    { productIdx: 9, warehouseIdx: 2, total: 11, reserved: 0 },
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
