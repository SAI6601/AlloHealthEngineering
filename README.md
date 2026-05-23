# Allo Inventory — Multi-Warehouse Reservation System

An inventory and order-fulfillment platform for multi-warehouse retail and D2C brands. Built to solve the race condition between checkout and payment using a **reservation-based hold** mechanism.

## 🏗 Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                 │
│  Product Listing ←─→ Reserve Dialog ←─→ Checkout     │
│  (auto-refresh 5s)   (warehouse +     (countdown +   │
│                       quantity)        confirm/cancel)│
└────────────┬─────────────────────────────┬───────────┘
             │ REST API (App Router)       │
┌────────────▼─────────────────────────────▼───────────┐
│              API Routes (/api/*)                      │
│  GET /products  │ POST /reservations                  │
│  GET /warehouses│ POST /reservations/:id/confirm      │
│                 │ POST /reservations/:id/release      │
│                 │ POST /cron/expire-reservations      │
└────┬────────────────────────────────────────┬────────┘
     │                                        │
┌────▼────────┐                     ┌────────▼────────┐
│ Neon Postgres│                     │  Upstash Redis  │
│ (Prisma ORM) │                     │  (Idempotency)  │
│  - Products  │                     │  24h key TTL    │
│  - Warehouses│                     └─────────────────┘
│  - StockLevels│
│  - Reservations│
└───────────────┘
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A [Neon](https://neon.tech) Postgres database (free tier)
- An [Upstash](https://upstash.com) Redis instance (free tier)

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/allo-health-inventory.git
cd allo-health-inventory
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:
- `DATABASE_URL` — your Neon Postgres connection string
- `UPSTASH_REDIS_REST_URL` — your Upstash Redis REST URL
- `UPSTASH_REDIS_REST_TOKEN` — your Upstash Redis REST token
- `CRON_SECRET` — any secret string (used by Vercel Cron)

### 3. Set up the database

```bash
# Push schema to database
npm run db:push

# Seed with sample data
npm run db:seed
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 📦 Data Model

| Model | Purpose |
|---|---|
| **Product** | SKU, name, description, price |
| **Warehouse** | Name, location |
| **StockLevel** | Per-product-per-warehouse stock: `totalUnits` and `reservedUnits`. Available = total - reserved. Compound unique key `(productId, warehouseId)` |
| **Reservation** | Links product + warehouse + quantity. Status: `PENDING` → `CONFIRMED` or `RELEASED`. Has `expiresAt` (10 min from creation) |

## 🔒 Concurrency: How Reservations are Race-Condition Free

This is the core of the system. The reservation endpoint uses **Postgres row-level locking** via `SELECT ... FOR UPDATE` inside a **Prisma interactive transaction**:

```
BEGIN TRANSACTION (Serializable isolation)
  1. SELECT * FROM StockLevel WHERE productId=? AND warehouseId=? FOR UPDATE
     → Acquires exclusive row lock. Concurrent transactions BLOCK here.
  2. Check: totalUnits - reservedUnits >= requestedQuantity
     → If not: ROLLBACK, return 409
  3. UPDATE StockLevel SET reservedUnits = reservedUnits + quantity
  4. INSERT Reservation (status=PENDING, expiresAt=now+10min)
COMMIT
```

**Why this works:** The `FOR UPDATE` lock serializes all concurrent access to the same `StockLevel` row. If two requests arrive simultaneously for the last unit, one will acquire the lock and succeed; the other will block until the first commits, then see the updated `reservedUnits` and fail with 409.

**Why not application-level locks (Redis)?** Database-level locking is the correct choice because the lock is *on the data itself*. There's no window between "check" and "update" where another request could sneak in. Redis is used only for idempotency caching, not for the core reservation logic.

## ⏰ Reservation Expiry

Reservations that aren't confirmed within 10 minutes are automatically released.

### Hybrid approach:

1. **Lazy cleanup on read** — Every time `GET /api/products` is called, we check for and release any expired `PENDING` reservations. This ensures users always see accurate stock counts.

2. **Vercel Cron Job** — A cron job runs every minute (`vercel.json`), hitting `POST /api/cron/expire-reservations` to batch-release expired reservations. This ensures cleanup happens even without traffic.

The cron endpoint is protected by a `CRON_SECRET` bearer token (Vercel injects this automatically for configured cron jobs).

## 🔑 Idempotency (Bonus)

The `POST /api/reservations` and `POST /api/reservations/:id/confirm` endpoints support an optional `Idempotency-Key` header.

**How it works:**
1. Client sends request with `Idempotency-Key: <unique-key>` header
2. Server checks Redis for `idempotency:<key>`
3. If found → returns the cached response (no side effects)
4. If not found → processes the request, stores `{ statusCode, body }` in Redis with 24h TTL
5. Subsequent retries with the same key get the original response

This prevents duplicate reservations on network retries or double-clicks.

## 🛠 API Reference

| Method | Path | Behaviour |
|---|---|---|
| `GET` | `/api/products` | List products with available stock per warehouse |
| `GET` | `/api/warehouses` | List all warehouses |
| `POST` | `/api/reservations` | Reserve units. Body: `{ productId, warehouseId, quantity }`. Returns 201 or 409 |
| `GET` | `/api/reservations/:id` | Get reservation details |
| `POST` | `/api/reservations/:id/confirm` | Confirm (payment succeeded). Returns 200 or 410 (expired) |
| `POST` | `/api/reservations/:id/release` | Release early (payment failed/cancelled). Returns 200 |

## 🎨 Frontend

- **Product Listing Page** (`/`): Grid of products with stock-per-warehouse badges, search, auto-refresh every 5s
- **Reserve Dialog**: Warehouse selector, quantity picker, total calculation
- **Checkout Page** (`/reservation/:id`): Live countdown timer, confirm/cancel buttons, real-time status updates

## ⚖️ Trade-offs & What I'd Do With More Time

### What's there
- ✅ Race-condition-free reservations with Postgres row-level locking
- ✅ Hybrid expiry (lazy + cron)
- ✅ Idempotency via Redis
- ✅ Zod validation shared between API and frontend
- ✅ Real-time stock updates (5s polling)
- ✅ Live countdown timer with color transitions
- ✅ Error states visible to user (409, 410)

### What I'd improve with more time
- **WebSocket/SSE for real-time updates** instead of polling every 5s
- **Optimistic locking** as a fallback for the SELECT FOR UPDATE approach
- **Rate limiting** on the reservation endpoint
- **User authentication** (currently anyone can reserve)
- **E2E tests** with Playwright for the full reservation flow
- **Load testing** with k6 to verify concurrency behavior under stress
- **Monitoring/alerting** for failed reservations and stuck expirations
- **Unit tests** for the transaction logic and expiry cleanup
- **Product images** — currently using placeholder icons

---

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── products/route.ts           # GET products
│   │   ├── warehouses/route.ts         # GET warehouses
│   │   ├── reservations/
│   │   │   ├── route.ts                # POST reserve
│   │   │   └── [id]/
│   │   │       ├── route.ts            # GET reservation
│   │   │       ├── confirm/route.ts    # POST confirm
│   │   │       └── release/route.ts    # POST release
│   │   └── cron/expire-reservations/route.ts
│   ├── reservation/[id]/page.tsx       # Checkout page
│   ├── page.tsx                        # Product listing
│   ├── layout.tsx                      # Root layout
│   └── globals.css                     # Design system
├── components/
│   ├── Navbar.tsx
│   ├── ProductCard.tsx
│   ├── ReserveDialog.tsx
│   ├── CountdownTimer.tsx
│   └── StockBadge.tsx
├── lib/
│   ├── prisma.ts                       # Prisma singleton
│   ├── redis.ts                        # Upstash client
│   ├── expiry.ts                       # Expiry cleanup
│   ├── idempotency.ts                  # Idempotency cache
│   └── utils.ts                        # cn, formatPrice
├── schemas/
│   └── reservation.ts                  # Zod schemas
└── generated/prisma/                   # Prisma client (gitignored)

prisma/
├── schema.prisma                       # Database schema
└── seed.ts                             # Seed data
```

## Deployment

1. Push to GitHub
2. Connect repo to [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy — Vercel auto-runs `prisma generate && next build`
5. Run `npm run db:push && npm run db:seed` locally (pointing to production DB) to set up and seed the database
