import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Allo Inventory — Multi-Warehouse Reservation System",
  description:
    "Inventory and order-fulfillment platform for multi-warehouse retail with race-condition-safe reservations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased`}>
        <Navbar />
        <main className="min-h-[calc(100vh-64px)]">{children}</main>
        <Toaster
          position="top-right"
          theme="dark"
          richColors
          closeButton
          toastOptions={{
            style: {
              background: "oklch(0.2 0.01 285)",
              border: "1px solid oklch(0.3 0.01 285)",
              color: "oklch(0.95 0.005 285)",
            },
          }}
        />
      </body>
    </html>
  );
}
