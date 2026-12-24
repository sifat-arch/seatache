# SeatLagbe — Hostel Seat Booking System (Backend API)

SeatLagbe is a hostel seat booking backend where students browse verified hostels, apply for a specific seat, hostel managers approve or reject applications for their own hostels, and seats are only confirmed after a server-verified Stripe payment.

- **Live client:** `<add your Vercel URL here>`
- **Live API:** `<add your Render/Railway URL here>/api/v1`
- **OpenAPI contract:** [`docs/openapi.yaml`](docs/openapi.yaml)

> This repository contains the **server** only. The client is a separate Next.js application that talks to this API.

---

## 1. Problem and solution

Finding and booking a hostel seat in Bangladesh is usually done through Facebook posts, phone calls and manual registers. The same seat is often promised to several students, prices change without a record, and managers have no reliable way to know whether an applicant has actually paid.

SeatLagbe solves this with one role-based backend that:

1. Lets students search approved hostels, inspect rooms and live seat availability, and apply for one seat at a time.
2. Lets managers review an applicant **before** taking payment, then reserves the seat for 24 hours so the student can pay.
3. Confirms a booking only after a **server-verified Stripe webhook** — never on the client's word.
4. Prevents double booking in the database itself, not just in application code.
5. Gives managers and admins live dashboards built from real booking and payment data.

---

## 2. Roles and permissions

| Capability | Student | Manager | Admin |
| --- | --- | --- | --- |
| Register / log in (email + password or Google) | Yes | Promoted by admin | Seeded |
| Browse, search and filter approved hostels | Yes | Yes | Yes |
| Apply for a seat | Yes | — | — |
| Cancel own `PENDING` / `APPROVED` booking | Yes | — | — |
| Pay for own `APPROVED` booking | Yes | — | — |
| Create hostels | — | Own only | All |
| Edit hostels | — | Own only | All |
| Delete hostels | — | Own only (blocked with `409` while active bookings exist) | All |
| Create / edit rooms and auto-generated seats | — | Own hostels only | All |
| Delete rooms | — | Own hostels only (blocked with `409` while active bookings exist) | All |
| Toggle seats between `AVAILABLE` and `MAINTENANCE` | — | Own hostels only | All |
| View applications for bookings | — | Own hostels only | All |
| Approve / reject / complete bookings | — | Own hostels only | All |
| View payments | Own only | Own hostels only | All + revenue |
| View users, change roles, block / unblock users | — | — | All (cannot block or change own role) |
| Approve / reject / feature / deactivate hostels | — | — | All |
| Write a review | After a `PAID` or `COMPLETED` booking at that hostel | — | — |

Additional rules enforced on the server:

- Self-registration and Google login always create a `STUDENT`. Only an admin can promote a user to `MANAGER` or `ADMIN`, so nobody can self-register as a manager and publish fake listings.
- A blocked user cannot log in, and every authenticated request re-checks `isBlocked` from the database so blocking also invalidates tokens that were already issued.
- An admin cannot change their own role or block their own account.
- Every ownership check is performed on the server for the current database user; hidden UI buttons are never treated as security.

---

## 3. Features

### Authentication and accounts

- Email/password registration (`STUDENT` only) and login with bcrypt password hashes.
- Google Sign-In via `google-auth-library` ID-token verification; new Google users become `STUDENT`, existing users keep their current role.
- One JWT system for both login methods: the server signs `{ id, email, role }` with `JWT_SECRET`, default 7-day expiry.
- `GET /api/v1/auth/me` restores the session after a page reload.
- `PATCH /api/v1/users/me` updates only the whitelisted profile fields (`name`, `phone`, `university`, `avatar`); email and role are read-only.
- Admin user management: list/search/filter users, change role, block/unblock. Role changes and blocks take effect on the very next request, even with an old token.
- Auth routes (`/auth/register`, `/auth/login`, `/auth/google`) are rate-limited to 30 requests per 15 minutes per IP (`429`).
- Failed logins return the same generic `401` message for unknown email, Google-only account and wrong password.

### Hostels, rooms and seats

- Public listing (`GET /api/v1/hostels`) exposes only `APPROVED` + active hostels, with server-side search (`name`, `area`, `city`), filters (`city`, `genderType`, `minPrice`, `maxPrice`, `amenities`), sort (`newest`, `price_asc`, `price_desc`, `name`) and pagination.
- Featured hostels endpoint for the home page, and public details including active rooms, seats with live status, reviews and average rating.
- Managers create hostels with `approvalStatus: PENDING`; admin-created hostels start `APPROVED`. Managers see their own hostels (with approval badge and seat counts) via `GET /api/v1/hostels/my`.
- Admin moderation: `GET /api/v1/admin/hostels` and `PATCH /api/v1/admin/hostels/:id/approve` (approve/reject, feature/unfeature, activate/deactivate).
- Creating a room auto-generates `capacity` seats labelled `A`, `B`, `C`, … in the same database transaction.
- Room `capacity` is immutable after creation; any attempt to change it is rejected with `400`. Room rent edits and room create/delete keep the hostel's `startingPrice` (minimum active room rent) in sync.
- Manager edits/deletes are restricted to their own hostels; admins can manage all.
- Deleting a hostel or room with an `APPROVED` or `PAID` booking returns `409` and a clear message. If no active booking exists but historical bookings do, the record is archived (`isActive: false`, pending applications cancelled) so booking/payment history is preserved; otherwise it is hard-deleted.

### Bookings

- A student applies with `{ seatId, moveInDate, durationMonths, note }` for an `AVAILABLE` seat in an `APPROVED`, active hostel and active room.
- Price snapshot at application time: `monthlyRentSnapshot`, `admissionFeeSnapshot` and `totalAmount = monthlyRentSnapshot + admissionFeeSnapshot` are stored on the booking, so later rent changes never affect existing applications.
- One active booking per student: a student cannot create a new application while holding a `PENDING`, `APPROVED` or `PAID` booking (`409`).
- The student can edit `moveInDate`/`note` while the booking is `PENDING`, and can cancel a `PENDING` or `APPROVED` booking.
- Approval is a database transaction that locks the seat row, re-checks availability, marks the seat `RESERVED`, sets `paymentDeadline = now + 24 hours`, and auto-rejects other `PENDING` applications for that seat with reason `"Seat booked by another student"`.
- If two approvals race for the same seat, the row lock serialises them and the loser receives `409` ("This seat was just booked by another student"); partial unique indexes are the final database-level safety net.
- Expiry is lazy: overdue `APPROVED` bookings become `EXPIRED`, pending payments become `FAILED`, and the seat returns to `AVAILABLE` before booking reads, new applications, approvals, payment attempts and seat edits. An optional in-process cron job runs the same expiry routine every 5 minutes as a safety net; correctness never depends on it.
- Managers see applications for their own hostels, and admins see all bookings. A booking can be viewed by its student, the owning manager or an admin only.

### Payments

- `POST /api/v1/payments/create-checkout-session` (student, own `APPROVED` booking only) creates a Stripe Checkout Session in `payment` mode for the booking's `totalAmount` in USD (`amount × 100`). The payment row and booking `paymentStatus: PENDING` are saved after Stripe responds, inside a transaction that re-locks the booking and verifies it is still awaiting payment.
- `POST /api/v1/payments/webhook` is mounted **before** `express.json()` with `express.raw({ type: "application/json" })` so the signature is verified against the exact raw bytes using `STRIPE_WEBHOOK_SECRET`.
- `checkout.session.completed` marks the payment `SUCCEEDED` (storing the PaymentIntent ID and `paidAt`), moves an `APPROVED` booking to `PAID` / `paymentStatus: SUCCEEDED`, and marks the seat `OCCUPIED` — all in one transaction with the same seat → booking lock order used elsewhere.
- Webhooks are idempotent: replayed deliveries do not double-charge or change timestamps. Unknown sessions and unrelated events are acknowledged with `200` but ignored. Invalid or missing signatures return `400`.
- A late payment for an `EXPIRED`/cancelled/rejected booking (or a second session on an already `PAID` booking) is recorded on the `Payment` row with `SUCCEEDED`, but never revives the booking or occupies the seat.
- `checkout.session.expired` marks the pending payment `FAILED` only; the booking remains `APPROVED` until the 24-hour deadline (or student cancellation).
- Payment history endpoints: student own (`/payments/my`), manager own hostels (`/payments/manager`), admin all (`/admin/payments`), each with `meta.totalRevenue` for `SUCCEEDED` payments in scope.

### Stats and reviews (reviews are the bonus feature)

- `GET /api/v1/stats/student` — totals, active booking, application counts, `totalPaid`, bookings by status and recent bookings.
- `GET /api/v1/stats/manager` — hostels, rooms, seat status counts, pending applications, total earnings, bookings by status, recent bookings and a 6-month chart (bookings + earnings).
- `GET /api/v1/stats/admin` — user/role counts, hostel/room/seat/booking/payment totals, pending hostels, platform revenue, 6-month chart, recent bookings and payments.
- `GET /api/v1/stats/me` — dispatches to the stats shape for the caller's current role.
- Reviews (bonus): a student can write **one** review per hostel only after a `PAID` or `COMPLETED` booking at that hostel, and can edit or delete only their own review. Hostel details show `reviewCount` and `averageRating`.

---

## 4. Booking flow

```
Browse hostels -> Hostel details -> Choose room -> Choose an AVAILABLE seat
   -> Apply (move-in date, duration, note)                  Booking: PENDING,  Seat: AVAILABLE
   -> Manager approves (transaction)                        Booking: APPROVED, Seat: RESERVED
                                                            paymentDeadline = now + 24 hours
                                                            other PENDING applications for the seat
                                                            auto-rejected: "Seat booked by another student"
   -> Student pays with Stripe Checkout                     Payment: PENDING, Booking.paymentStatus: PENDING
   -> Stripe webhook verifies signature (raw body)         Booking: PAID,     Seat: OCCUPIED
                                                            Payment: SUCCEEDED, Booking.paymentStatus: SUCCEEDED
   -> Stay ends / checkout (manager marks COMPLETED)        Booking: COMPLETED, Seat: AVAILABLE
```

### Allowed status transitions

| From | To | Who | Seat after |
| --- | --- | --- | --- |
| — | `PENDING` | Student applies | `AVAILABLE` (unchanged) |
| `PENDING` | `APPROVED` | Manager (own hostel) / Admin | `RESERVED` |
| `PENDING` | `REJECTED` | Manager (own hostel) / Admin, with a reason | `AVAILABLE` |
| `PENDING` | `CANCELLED` | Student (own) | `AVAILABLE` |
| `APPROVED` | `PAID` | Stripe webhook (server-verified) | `OCCUPIED` |
| `APPROVED` | `CANCELLED` | Student (own) | `AVAILABLE` |
| `APPROVED` | `EXPIRED` | System after the 24-hour deadline | `AVAILABLE` |
| `PAID` | `COMPLETED` | Manager (own hostel) / Admin | `AVAILABLE` |

Any other transition returns `400`. A `PAID` booking cannot be cancelled by the student, and a `PENDING` booking cannot be completed or paid.

### Concurrency and double-booking protection

1. **Application-level transaction + row locks** — every operation that locks both rows acquires them in a fixed order (`Seat` first, then `Booking`) and re-reads the current state inside the transaction. Approval re-checks that the seat is still `AVAILABLE`.
2. **Partial unique indexes in PostgreSQL** — migration `20261222123109_init` adds:
   - `one_active_booking_per_seat`: at most one booking per seat with status `APPROVED` or `PAID`.
   - `one_active_booking_per_student`: at most one booking per student with status `PENDING`, `APPROVED` or `PAID`.
3. **Prisma `P2002` handling** — if the unique index still fires under race conditions, the API maps it to `409 Conflict` instead of a `500`.

---

## 5. Design decisions

### Approval before payment (the main design decision)

In a real hostel, the manager needs to check whether an applicant fits the hostel (gender type, university, move-in date) before taking money. If the student paid first and the manager rejected the application, the system would need refunds. SeatLagbe therefore approves first and then gives the student a **24-hour payment window**:

- Approval reserves the seat (`RESERVED`) and sets `paymentDeadline`.
- If the student does not pay within 24 hours, the booking becomes `EXPIRED` and the seat is released.
- If the student pays within the window, the server-verified webhook confirms the booking (`PAID`) and occupies the seat (`OCCUPIED`).

**Why this is still "pay before confirmation":** the seat is not confirmed for the stay until the Stripe webhook proves payment succeeded. The only thing approval reserves is a temporary 24-hour option to pay. This avoids refunds in the MVP while still satisfying "pay online before the booking is confirmed".

**Trade-off:** a seat can stay `RESERVED` for up to 24 hours while other applicants are auto-rejected for that seat. If the approved student abandons checkout, those other applicants have to apply again after expiry. This is acceptable for the MVP because lazy expiry releases the seat immediately on the first read/approval/payment attempt after the deadline, and the cron job is only a safety net.

### Token storage: `localStorage` + `Authorization: Bearer`

The client (Vercel) and server (Render/Railway) live on different domains. `httpOnly` cookies on cross-site requests need `SameSite=None`, which browsers can block as third-party cookies and which would break the live demo. The client therefore stores the JWT in `localStorage` and sends it as `Authorization: Bearer <token>`.

The trade-off is that `localStorage` is readable by JavaScript, so an XSS bug could expose the token. Mitigations: React escapes output by default, the client never uses `dangerouslySetInnerHTML` with user content, tokens expire after 7 days, and the server re-checks `isBlocked` and the user's current `role` from the database on every request. A future upgrade is an `httpOnly` refresh-token cookie plus a short-lived access token kept in memory. (The server also accepts a cookie named `accessToken` if one is sent, but the documented client flow is `localStorage` + Bearer header.)

### Other notable decisions

- **Price snapshot:** `monthlyRentSnapshot`, `admissionFeeSnapshot` and `totalAmount` are copied onto the booking at application time, so managers can change rents without rewriting agreed prices.
- **Payment status mapping:** `Payment.status` and `Booking.paymentStatus` use the SRS enum `UNPAID | PENDING | SUCCEEDED | FAILED | REFUNDED`. A paid booking has `Booking.status = PAID`, `Booking.paymentStatus = SUCCEEDED` and a `Payment` row with `status = SUCCEEDED`; there is no separate `PAID` payment status.
- **Archive instead of destructive delete:** when a hostel or room has booking history but no active booking, deleting it archives the record (`isActive: false`, pending applications cancelled) so payments and history stay intact. With no history at all it is hard-deleted.
- **Immutable room capacity:** seats are generated from capacity at creation, so capacity cannot be changed afterwards; delete and recreate the room instead.
- **Lazy expiry + optional cron:** expiry runs synchronously before any relevant read/write, so correctness does not depend on a background job or on the server staying up. The cron job only reduces the window in which an expired booking is still visible in list endpoints.
- **Seat state machine:** only the owning manager (or an admin) can rename a seat or move it between `AVAILABLE` and `MAINTENANCE`. A seat with an active (`PENDING`, `APPROVED` or `PAID`) booking cannot have its status changed (`409`); renaming its label is still allowed. Only an `AVAILABLE` seat can enter maintenance and only a `MAINTENANCE` seat can return to `AVAILABLE`.

---

## 6. Tech stack

- **Runtime / language:** Node.js (Bun or npm for installing packages), TypeScript (strict, ESM)
- **Framework:** Express 5
- **Database:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg`, split schema under `prisma/schema/`, generated client at `src/generated/prisma`)
- **Validation:** Zod 4 on every request body and query, with `.strict()` objects rejecting unknown fields
- **Auth:** `jsonwebtoken` (JWT), `bcryptjs`, `google-auth-library`
- **Payments:** Stripe Node SDK (`stripe` 23.x) — Checkout Sessions and raw-body webhook signature verification
- **Security / operations:** `helmet`, `cors` allowlist, `cookie-parser`, `express-rate-limit`, `node-cron`
- **Date utilities:** `date-fns`
- **Testing:** Vitest + Supertest integration tests against a real PostgreSQL database
- **Linting / formatting:** Biome (tabs, double quotes)

### Project structure

```
prisma/
  schema/                split Prisma models (user, hostel, room, seat, booking, payment, review, enums)
  migrations/            initial migration + partial unique indexes for double-booking protection
  seed.ts                demo users, 6 hostels, rooms, seats, bookings, payments and reviews
src/
  app.ts                 Express app: security, CORS, raw Stripe webhook route, JSON routes, error handlers
  server.ts              HTTP listener, optional expiry cron, graceful shutdown
  generated/prisma/      generated Prisma client (gitignored, recreate with `prisma generate`)
  app/
    config/              Zod-validated environment config
    lib/                 Prisma client, Stripe client, Google auth client, cron
    middleware/          auth (JWT + DB role/block check), validateRequest, rate limit, error handlers
    module/              auth, user, hostel, room, seat, booking, payment, stats, review
    utils/               AppError, catchAsync, sendResponse, pagination, jwt, ownership, seat labels
tests/                   Vitest + Supertest integration tests and helpers
docs/openapi.yaml        OpenAPI 3.0 contract for every endpoint
```

---

## 7. Demo accounts

The seed script creates one admin, one manager and seven students. The three required demo accounts are:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@nestseat.com` | `Admin@123` |
| Manager | `manager@nestseat.com` | `Manager@123` |
| Student | `student@nestseat.com` | `Student@123` |

Additional seeded students use `student2@nestseat.com` … `student7@nestseat.com` with password `Student@123`.

What the seed creates:

- **6 APPROVED hostels**, all owned by the demo manager:
  - Dhaka: Mirpur Student Nest (`Mirpur`, featured, co-ed), Uttara Scholars Home (`Uttara`, male), Dhanmondi Lake View Hostel (`Dhanmondi`, featured, female)
  - Chattogram Hilltop Hostel (`Nasirabad`, co-ed)
  - Khulna Riverside Residence (`KDA Avenue`, male)
  - Sylhet Tea Garden Hostel (`Amberkhana`, female)
- **3–4 rooms per hostel** with auto-generated seats (`A`, `B`, `C`, …), image URLs, amenities, rules and admission fees.
- **Seats in every state:** available seats, reserved/occupied seats from active bookings, and a few seats in `MAINTENANCE`.
- **Bookings across every status** with coherent payments and seat states:
  - `PENDING` (seat still `AVAILABLE`)
  - `APPROVED` with a `PENDING` payment, seat `RESERVED`, and a live 24-hour payment deadline
  - `PAID` with a `SUCCEEDED` payment and `OCCUPIED` seat
  - `COMPLETED` with a `SUCCEEDED` payment and freed seat
  - `REJECTED` with a reason
  - `CANCELLED` with a `FAILED` payment
  - `EXPIRED` with a `FAILED` payment and freed seat
- **2 reviews** from students who have paid/completed stays.

The seed resets the database tables in foreign-key-safe order before inserting data, so it is safe to re-run.

---

## 8. Running locally

### Prerequisites

- Node.js 20+ (Node 24 tested) and npm (or Bun)
- PostgreSQL 16/17 running locally
- A Stripe account in **test mode** (for checkout + webhook testing)
- A Google OAuth client ID (only needed to test Google login)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
#    macOS/Linux:
cp .env.example .env
#    Windows PowerShell:
#    Copy-Item .env.example .env

# 3. Edit .env with your database URL, JWT secret and keys (see table below)

# 4. Generate the Prisma client
npx prisma generate

# 5. Create the database schema (runs prisma/migrations, including the partial unique indexes)
npx prisma migrate dev --name init
#    or, on an existing database / production:
npx prisma migrate deploy

# 6. Seed demo data
npx prisma db seed

# 7. Start the development server (auto-reload)
npm run dev
#    or: npm run build && npm start
```

The API listens on `http://localhost:${PORT}` (default `5000`). Check it with:

```bash
curl http://localhost:5000/api/v1/health
```

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No (default `development`) | `development`, `test` or `production`. Controls CORS localhost allowance, error verbosity and `trust proxy`. |
| `PORT` | No (default `5000`) | HTTP port. |
| `DATABASE_URL` | Yes | PostgreSQL connection string, e.g. `postgresql://postgres:postgres@localhost:5432/nestseat?schema=public`. |
| `JWT_SECRET` | Yes | Long random string (minimum 16 characters; use 32+). |
| `JWT_EXPIRES_IN` | No (default `7d`) | JWT lifetime. |
| `BCRYPT_SALT_ROUNDS` | No (default `10`) | bcrypt cost factor (4–15). |
| `GOOGLE_CLIENT_ID` | For Google login | OAuth client ID used to verify Google ID tokens. |
| `STRIPE_SECRET_KEY` | For payments | Stripe test/live secret key (`sk_test_...`). |
| `STRIPE_WEBHOOK_SECRET` | For payments | Stripe webhook signing secret (`whsec_...`). |
| `CLIENT_URL` | No (default `http://localhost:3000`) | Allowed browser origin (no trailing slash). Localhost origins are additionally allowed only when not in production. |

Secrets live only in `.env`; `.env` is gitignored and `.env.example` documents the required variables.

### Testing Stripe locally

Use the Stripe CLI to forward events to the local webhook and copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`:

```bash
stripe listen --forward-to localhost:5000/api/v1/payments/webhook
```

The API handles `checkout.session.completed` and `checkout.session.expired`. For production, add a webhook endpoint in the Stripe Dashboard pointing to `https://<your-server>/api/v1/payments/webhook` for those events.

The checkout session uses `success_url = ${CLIENT_URL}/payment/success?bookingId=...&session_id={CHECKOUT_SESSION_ID}` and `cancel_url = ${CLIENT_URL}/payment/cancel?bookingId=...`, so the client can show the right state when Stripe redirects back.

---

## 9. API overview

- **Base path:** `/api/v1`
- **Auth header:** `Authorization: Bearer <token>` on all private endpoints.
- **Success envelope:** `{ "success": true, "statusCode": 200, "message": "...", "data": ..., "meta"?: { "page", "limit", "total", "totalPages", ... } }`
- **Error envelope:** `{ "success": false, "statusCode": 400, "message": "...", "errors"?: [{ "path": "field", "message": "..." }] }`
- **Status codes:** `400` validation / invalid state transition, `401` missing or invalid token / bad credentials, `403` wrong role, not owner, or blocked account, `404` resource not found, `409` conflict (duplicate email, seat taken, active booking exists, duplicate review), `429` auth rate limit, `502` Stripe failure, `503` Google/Stripe not configured.
- **Pagination:** `page` (default `1`) and `limit` (default `12` for hostels, `20` elsewhere; max `50`/`100`).
- **Snapshot / cron endpoints:** `GET /` returns API metadata; `GET /api/v1/health` returns health.

Full request/response schemas are in [`docs/openapi.yaml`](docs/openapi.yaml). Endpoint summary:

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/auth/register` | Public |
| `POST` | `/auth/login` | Public |
| `POST` | `/auth/google` | Public |
| `GET` | `/auth/me` | Any logged-in user |
| `PATCH` | `/users/me` | Any logged-in user |
| `GET` | `/admin/users` | Admin |
| `PATCH` | `/admin/users/:id/role` | Admin (cannot change self) |
| `PATCH` | `/admin/users/:id/block` | Admin (cannot block self) |
| `GET` | `/hostels` | Public |
| `GET` | `/hostels/featured` | Public |
| `GET` | `/hostels/my` | Manager, Admin |
| `POST` | `/hostels` | Manager, Admin |
| `GET` | `/hostels/:id` | Public |
| `PATCH` | `/hostels/:id` | Manager (own), Admin |
| `DELETE` | `/hostels/:id` | Manager (own), Admin |
| `GET` | `/admin/hostels` | Admin |
| `PATCH` | `/admin/hostels/:id/approve` | Admin |
| `POST` | `/hostels/:hostelId/rooms` | Manager (own), Admin |
| `PATCH` | `/rooms/:id` | Manager (own), Admin |
| `DELETE` | `/rooms/:id` | Manager (own), Admin |
| `PATCH` | `/seats/:id` | Manager (own), Admin |
| `POST` | `/bookings` | Student |
| `GET` | `/bookings/my` | Student |
| `GET` | `/bookings/manager` | Manager |
| `GET` | `/bookings/:id` | Owner student, owning manager, Admin |
| `PATCH` | `/bookings/:id` | Student (own, `PENDING` only) |
| `PATCH` | `/bookings/:id/cancel` | Student (own) |
| `PATCH` | `/bookings/:id/approve` | Manager (own), Admin |
| `PATCH` | `/bookings/:id/reject` | Manager (own), Admin |
| `PATCH` | `/bookings/:id/complete` | Manager (own), Admin |
| `GET` | `/admin/bookings` | Admin |
| `POST` | `/payments/create-checkout-session` | Student (own `APPROVED` booking) |
| `POST` | `/payments/webhook` | Stripe (signature-verified, no JWT) |
| `GET` | `/payments/my` | Student |
| `GET` | `/payments/manager` | Manager |
| `GET` | `/admin/payments` | Admin |
| `GET` | `/stats/student` | Student |
| `GET` | `/stats/manager` | Manager |
| `GET` | `/stats/admin` | Admin |
| `GET` | `/stats/me` | Any logged-in user |
| `POST` | `/reviews` | Student (eligible booking) |
| `PATCH` | `/reviews/:id` | Student (own) |
| `DELETE` | `/reviews/:id` | Student (own) |

### Example: the core flow with `curl`

```bash
# 1. Log in as the demo student
curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@nestseat.com","password":"Student@123"}'

# 2. Browse approved hostels
curl -s "http://localhost:5000/api/v1/hostels?city=Dhaka&sort=price_asc&page=1&limit=12"

# 3. Apply for an AVAILABLE seat (use a free seat id from hostel details)
curl -s -X POST http://localhost:5000/api/v1/bookings \
  -H "Authorization: Bearer <STUDENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"seatId":"<SEAT_ID>","moveInDate":"2027-01-10","durationMonths":6,"note":"Quiet room please"}'

# 4. Manager approves the application
curl -s -X PATCH http://localhost:5000/api/v1/bookings/<BOOKING_ID>/approve \
  -H "Authorization: Bearer <MANAGER_TOKEN>"

# 5. Student creates a Stripe Checkout session
curl -s -X POST http://localhost:5000/api/v1/payments/create-checkout-session \
  -H "Authorization: Bearer <STUDENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"bookingId":"<BOOKING_ID>"}'

# 6. Pay on the returned Stripe URL; Stripe calls the webhook and the booking becomes PAID
```

---

## 10. Tests

Integration tests use **Vitest + Supertest** and exercise the real Express app against a real PostgreSQL database. They cover:

- **Auth and users:** registration/login/Google login (mocked Google verifier), validation errors, password hashing, blocked-user rejection on login and on existing tokens, immediate role changes, admin self-protection, profile whitelist.
- **Hostels, rooms, seats:** PENDING → admin approval flow, public visibility rules, search/filter/sort/pagination, ownership, auto-generated seats, immutable capacity, `startingPrice` sync, delete blocking (`409`) and archive/hard-delete semantics, seat maintenance rules.
- **Bookings and payments:** price snapshot, one-active-booking-per-student, auto-rejection of competing applications, every allowed and disallowed transition, ownership/role checks, Stripe Checkout session creation (mocked Stripe API), real signed webhook verification with `stripe.webhooks.generateTestHeaderString`, idempotent replays, invalid/missing signatures, unknown sessions, late payments, expiry, `checkout.session.expired`, and concurrent approvals/applications.
- **Stats and reviews:** role-scoped dashboard numbers and chart buckets, review eligibility, one-review-per-hostel, edit/delete ownership.

Because the tests truncate all tables between cases, **never point `TEST_DATABASE_URL` at your development or production database**.

```bash
# 1. Create a disposable test database, e.g. nestseat_test

# 2. Apply migrations to it (PowerShell example)
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nestseat_test?schema=public"
npx prisma generate
npx prisma migrate deploy

# 3. Run the test suite
$env:TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nestseat_test?schema=public"
npm test
```

If `TEST_DATABASE_URL` is not set, the suite falls back to `postgresql://postgres:postgres@localhost:5432/nestseat_test?schema=public`. It overrides `NODE_ENV=test`, JWT and Stripe secrets with deterministic test values, and disables auth rate limiting for the test run.

Other checks:

```bash
npm run build         # TypeScript compile (tsc)
npm run format:check  # Biome formatter check
npm run lint:check    # Biome linter
```

---

## 11. Future improvements (out of scope for the MVP)

These items are deliberately excluded to finish the MVP on time:

- **Monthly recurring rent collection** after the first payment (only the first month's rent + admission fee is collected now).
- **Automatic refunds.** The approval-before-payment flow avoids refunds in normal use; a late or failed payment after cancellation/expiry is recorded as a succeeded payment but is not refunded automatically.
- **Real-time chat** between students and managers.
- **Roommate matching, meal management and attendance tracking.**
- **Native mobile app.**
- **Short-lived access tokens with `httpOnly` refresh-token cookies** to remove the `localStorage` XSS trade-off.
- **Dedicated admin revenue reports / payout tracking**, notifications (email/SMS), image uploads (currently URLs), and multi-manager hostel ownership.
- **Automatic completion of bookings** after the stay end date; currently the manager marks a `PAID` booking `COMPLETED`.

---

## 12. Deployment notes

- **Database (Neon/Supabase):** set `DATABASE_URL` and run `npx prisma migrate deploy` and `npx prisma db seed` once.
- **Server (Render/Railway):** build with `npm install && npx prisma generate && npm run build`; start with `npm start` (runs `tsx src/server.ts`, and `tsx` is a runtime dependency). Set all environment variables from the table above with `NODE_ENV=production`.
- **Server (Vercel):** live production API: `https://seatlagbe-api-sifat-ullahs-projects-5efe800f.vercel.app`. The project uses Vercel's native Express preset (`src/app.ts` is the entrypoint; `vercel.json` keeps `npm install --include=dev` and `npm run build`, and the build script runs `prisma generate && tsc`). Add all environment variables from the table above to the Vercel project; relative imports use explicit `.js` extensions and the generated Prisma client uses `importFileExtension = "js"` so the emitted ESM runs on Vercel. On Vercel the optional `node-cron` job is not started; lazy booking expiry in the services covers correctness. Redeploy after changing env vars.
- **Stripe:** add a webhook endpoint `https://<server>/api/v1/payments/webhook` for `checkout.session.completed` and `checkout.session.expired`, and copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
- **Google:** add the production client origin (and `http://localhost:3000`) to the OAuth client's Authorized JavaScript origins.
- **CORS:** set `CLIENT_URL` to the deployed client origin with no trailing slash. In production only that origin (plus non-browser requests without an `Origin` header) is allowed.
