# SeatLagbe — Hostel Seat Booking System (Web Client)

SeatLagbe is a hostel seat booking web app where students browse verified hostels, apply for a specific seat, hostel managers approve or reject applications for their own hostels, and seats are only confirmed after a server-verified Stripe payment.

- **Live client:** https://seatlagbe-frontend.vercel.app
- **Live API:** https://seatlagbe-api.vercel.app/api/v1
- **Backend repository / README:** [`../README.md`](../README.md) · **API contract:** [`../docs/openapi.yaml`](../docs/openapi.yaml)

> This folder contains the **Next.js client** only. It talks to the Express + Prisma API in the repository root. Follow the backend README to run the API locally, or point `NEXT_PUBLIC_API_URL` at a deployed instance.

---

## 1. Problem and solution

Finding and booking a hostel seat in Bangladesh usually happens through Facebook posts, phone calls and paper registers. The same seat is often promised to several students, prices change without a record, and managers have no reliable way to know who has actually paid.

SeatLagbe gives each role one clear workspace:

1. **Students** search approved hostels, inspect rooms and live seat availability, apply for one seat at a time, track approval, and pay securely online once approved.
2. **Managers** publish hostels, manage rooms and seats, review applications **before** taking payment, and see paid bookings and earnings.
3. **Admins** moderate the platform: approve or reject new hostels, feature the best listings, manage users and roles, block abusive accounts, and monitor every booking and payment.
4. A booking is only confirmed after a **server-verified Stripe webhook** — never because the browser landed on a success URL.

---

## 2. Roles and permissions

| Capability | Student | Manager | Admin |
| --- | --- | --- | --- |
| Register / log in (email + password or Google) | Yes | Promoted by admin | Seeded |
| Browse, search and filter approved hostels | Yes | Yes | Yes |
| Apply for a seat | Yes | — | — |
| Edit own `PENDING` application | Yes | — | — |
| Cancel own `PENDING` / `APPROVED` booking | Yes | — | — |
| Pay for own `APPROVED` booking with Stripe | Yes | — | — |
| Write / edit / delete a review (one per hostel, after a `PAID` or `COMPLETED` booking) | Yes | — | — |
| Create hostels (new listings start `PENDING` approval) | — | Own only | All |
| Edit hostels | — | Own only | All |
| Delete hostels | — | Own only (blocked while active bookings exist) | All |
| Create / edit / delete rooms and seats | — | Own hostels only | All |
| Rename seats; toggle `AVAILABLE` ↔ `MAINTENANCE` | — | Own hostels only | All |
| Review applications: approve / reject with reason / mark completed | — | Own hostels only | All |
| View payments | Own only | Own hostels only | All + total revenue |
| Manage users: search, change role, block / unblock | — | — | All (cannot block or demote self) |
| Approve / reject / feature / deactivate hostels | — | — | All |

The UI hides actions a role cannot perform, but that is only convenience — the API performs the real ownership and role checks on every request.

---

## 3. Features

### Public browsing

- **Home page** — hero with a search bar (keyword + city), featured hostels from the API, a "How it works" section, a live stats strip (approved hostels, seats, cities, students), and the footer.
- **Hostel listing (`/hostels`)** — server-side search (name, area, city), filters for city, gender type, price range and amenities, sorting (newest, price low → high, price high → low, name), and pagination. Every filter, sort and page is stored in the URL query string, so the view is shareable and survives reload / back button.
- **Hostel details (`/hostels/[id]`)** — photo gallery, description, amenities, house rules, location and admission fee, average rating, reviews, and the room list. Each room shows rent, capacity and its seats with live status (`AVAILABLE` / `RESERVED` / `OCCUPIED` / `MAINTENANCE`). Only available seats can be selected for an application.
- **Apply** — a logged-out visitor clicking a seat is sent to `/login?redirect=/hostels/<id>?seat=<seatId>` and returned to the same hostel with that seat selected after logging in. A logged-in non-student gets a clear toast instead.
- Loading skeletons, an empty state ("No hostels found — try clearing filters") and an error state with a Retry button on every data page.

### Authentication and profile

- Email + password login and registration with React Hook Form + Zod and field-level error messages under each input.
- Google Sign-In with `@react-oauth/google`. The Google button only renders when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is configured; without it the app degrades gracefully to email/password only.
- Demo account quick-fill buttons on the login page for student, manager and admin.
- `?redirect=` support: after login the user returns to the intended page or to their role dashboard.
- Session restored on full page reload through `GET /auth/me`; JWT stored in `localStorage` and attached to requests as `Authorization: Bearer <token>`.
- Protected dashboard routes: while the session is restoring a spinner is shown; unauthenticated users are redirected to `/login?redirect=<intended path>`; a user opening another role's dashboard is redirected to `/unauthorized`.
- **Profile** (`/dashboard/profile`) — shared by all roles: update name, phone, university and avatar URL (with live avatar preview); email, role and sign-in method are read-only.

### Student

- **Overview** (`/dashboard/student`) — total applications, pending applications, total paid and active booking; active booking card with pay/cancel actions; recent applications; quick links.
- **My bookings** (`/dashboard/student/bookings`) — all applications with status and payment badges, filter by status, pagination, Pay Now for approved bookings and Cancel with a confirmation modal.
- **Booking details** (`/dashboard/student/bookings/[id]`) — hostel / room / seat, move-in and end dates, price breakdown, manager's rejection reason when rejected, payment history, timeline, and status-specific actions:
  - **Edit** move-in date and note while `PENDING`
  - **Cancel** while `PENDING` or `APPROVED` (confirmation modal first)
  - **Pay now** while `APPROVED`, with a live countdown to the 24-hour payment deadline
  - **Print receipt** (browser print view) when `PAID` or `COMPLETED`; print styles hide the sidebar, header and action buttons
- **Apply modal** — seat summary, move-in date (not in the past), duration (1–12 months), optional note to the manager, and a live price breakdown (first month's rent + admission fee = total). Client-side validation with Zod mirrors the server rules.
- **Reviews (bonus)** — after a `PAID` or `COMPLETED` booking at a hostel, the student can write one review per hostel (star rating + comment), and edit or delete their own review.

### Manager

- **Overview** (`/dashboard/manager`) — real stats from `/stats/manager`: hostels, rooms, seats, available / reserved / occupied / maintenance seats, pending applications and total earnings; a Recharts chart of monthly earnings and bookings; bookings-by-status breakdown; recent applications; links to manage hostels.
- **My hostels** (`/dashboard/manager/hostels`) — cover image, approval badge, featured / deactivated badges, room and seat counts, live seat breakdown, starting price, plus Edit, Manage rooms and Delete (with confirmation). Deleting a hostel with active bookings is blocked by the API and the error is shown as a toast; hostels with only history are archived instead.
- **Create / edit hostel** — name, description, address, city, area, gender type, admission fee, image URLs (with preview), amenities (quick-add chips + free text) and house rules. New hostels show a clear "Pending approval" notice.
- **Rooms & seats** (`/dashboard/manager/hostels/[id]/rooms`) — add, edit and delete rooms; seats are generated automatically from capacity; capacity is fixed after creation and the edit form does not send it; rename any seat; toggle a seat between `AVAILABLE` and `MAINTENANCE` (seats with active bookings are locked).
- **Applications inbox** (`/dashboard/manager/bookings`) — all applications for the manager's hostels with a status filter and pagination. Approve (confirmation modal explaining the 24-hour reservation), reject with a required reason (modal), and mark `PAID` bookings `COMPLETED` at checkout (confirmation modal).
- **Payments** (`/dashboard/manager/payments`) — every payment for the manager's hostels with student, hostel, seat, amount, status, date and Stripe session id, a status filter, pagination and total revenue.

### Admin

- **Overview** (`/dashboard/admin`) — platform totals: users by role, hostels, pending hostels (with a review banner), rooms, seats, bookings, payment records and total revenue; revenue & bookings chart; bookings-by-status breakdown; recent bookings and recent payments; quick links to management pages.
- **User management** (`/dashboard/admin/users`) — debounced search by name or email, role filter, pagination, change a user's role (with confirmation), block / unblock (with confirmation). Actions on your own row are disabled.
- **Hostel management** (`/dashboard/admin/hostels`) — search and filters for approval status and active state, pagination, and actions with confirmation where destructive: approve, reject, feature / unfeature, deactivate / activate, delete. A public-page link is shown only when a hostel is actually publicly visible (approved, active and has at least one room).
- **All bookings** (`/dashboard/admin/bookings`) — every booking on the platform with the same status filter and approve / reject / complete transitions as a manager.
- **All payments** (`/dashboard/admin/payments`) — every Stripe payment record with status filter, pagination and total platform revenue.

### Payments (Stripe Checkout)

- **Pay Now** calls `POST /payments/create-checkout-session` for the student's own `APPROVED` booking and redirects the browser to the returned Stripe Checkout URL. API errors (for example Stripe not configured) are shown as a toast.
- **Success page** (`/payment/success?bookingId=...&session_id=...`) — student-only. It re-fetches the booking from the API and, while the booking is still `APPROVED`, polls again every few seconds because **the webhook, not the redirect, is the source of truth**. When the booking becomes `PAID` it shows a confirmation and booking summary; if confirmation takes longer it shows a "still waiting" notice with a Check again button; if the booking can no longer be paid (expired, cancelled, rejected) it explains why.
- **Cancel page** (`/payment/cancel?bookingId=...`) — student-only. It explains that no money was taken, shows the booking summary and remaining time before the payment deadline, and offers a "Try payment again" button that creates a fresh checkout session, or a link back to the booking.
- Both pages redirect unauthenticated visitors to login with a redirect back, and non-students to `/unauthorized`.

### Shared UI / UX

- Fully responsive mobile, tablet and desktop layouts: single-column mobile views, a hamburger-triggered dashboard sidebar drawer, horizontally scrollable tables on small screens, and no horizontal page scroll at 375 px.
- Toast notifications (sonner) for every mutation success and failure.
- Confirmation modal before every destructive or one-way action (delete, cancel, reject, approve, complete, deactivate, change role, block).
- Consistent status badges: `PENDING` amber, `APPROVED` blue, `PAID` green, `REJECTED` / `EXPIRED` red, `CANCELLED` gray, `COMPLETED` purple.
- Loading skeletons/spinners, empty states and error states with retry on every data page; submit buttons are disabled and show a spinner while a request is pending.
- Custom 404 (`not-found.tsx`) and 403 (`/unauthorized`) pages.

---

## 4. Tech stack

- **Framework:** Next.js 16.5.3 (App Router, React Server Components where useful) and React 19.3
- **Language:** TypeScript 7 (strict)
- **Styling:** Tailwind CSS 3.4 with a custom brand/ink palette and small shared component classes
- **Forms & validation:** React Hook Form 7 + Zod 4 via `@hookform/resolvers` (client schemas mirror the server's rules)
- **HTTP:** Axios instance with a base URL from env, a request interceptor that adds the Bearer token, and a response interceptor that clears the session and broadcasts an unauthorized event on `401`
- **State / data fetching:** small `useFetch` hook (data, loading, error, refetch) plus `AuthContext` — no extra data-fetching library
- **Icons:** `lucide-react`
- **Charts:** Recharts 3 (composed bar + line chart for earnings and bookings; status breakdown bars)
- **Google login:** `@react-oauth/google`
- **Notifications:** `sonner`
- **Utilities:** `clsx`

### Project structure

```
src/
  app/
    layout.tsx                 Root layout: Providers (Auth + Toaster + optional GoogleOAuthProvider), metadata
    globals.css                Tailwind layers, base styles, print rules
    not-found.tsx              404 page
    unauthorized/page.tsx      403 page
    (public)/                  Navbar + Footer layout
      page.tsx                 Home
      hostels/page.tsx         Listing (URL query params)
      hostels/[id]/page.tsx    Hostel details + rooms + seats + reviews + apply
      payment/success/page.tsx Stripe success return
      payment/cancel/page.tsx  Stripe cancel return
    (auth)/login, register     Auth pages (redirect support)
    dashboard/
      layout.tsx               Client role guard + sidebar shell
      page.tsx                 Redirects to the role dashboard
      student/…                Overview, bookings list, booking detail
      manager/…                Overview, hostels (+ new / edit / rooms), bookings, payments
      admin/…                  Overview, users, hostels, bookings, payments
      profile/page.tsx         Shared profile page
  components/
    ui/                        Button, Input, Select, Textarea, Checkbox, Badge, Modal, ConfirmModal,
                               Skeleton, Spinner, EmptyState, ErrorState, Pagination, StatCard, PageHeader, StarRating
    layout/                    Navbar, Footer, DashboardSidebar, StatusPageActions
    home/                      HeroSearch, FeaturedHostels, HowItWorks, StatsStrip
    hostel/                    HostelCard, HostelsBrowser, HostelDetailsClient, RoomCard, SeatBadge, ApplyModal, ReviewsSection
    booking/                   BookingCard, BookingManageCard, ApplicationsInbox, PriceBreakdown, StatusBadge
    manager/                   HostelForm, RoomFormModal
    admin/                     AdminHostelsClient
    payment/                   PaymentSuccessClient, PaymentCancelClient
    payments/                  PaymentsList (manager + admin)
    charts/                    StatsChart, BookingStatusBreakdown
    auth/                      LoginForm, RegisterForm, GoogleAuthButton
    providers.tsx              AuthProvider + Toaster + conditional GoogleOAuthProvider
  context/AuthContext.tsx      user, token, loading, login, register, loginWithGoogle, logout, refreshUser, updateUser
  hooks/                       useFetch, useDebounce, useCountdown, useCheckout, useStudentGuard
  lib/                         api (Axios), validations (Zod), constants, format, cn, google
  types/index.ts               API types: User, Hostel, Room, Seat, Booking, Payment, Stats, …
```

### Route map

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Hero + search, featured hostels, how it works, stats strip |
| `/hostels` | Public | Listing with search, filters, sort, pagination (URL query params) |
| `/hostels/[id]` | Public | Details, gallery, amenities, rules, reviews, rooms/seats, apply |
| `/login`, `/register` | Public | Email/password + Google, supports `?redirect=` |
| `/dashboard` | Private | Redirects to the role dashboard |
| `/dashboard/student` | Student | Overview stats + active booking |
| `/dashboard/student/bookings` | Student | My bookings |
| `/dashboard/student/bookings/[id]` | Student | Booking details, pay, cancel, edit, receipt |
| `/dashboard/manager` | Manager | Overview stats + chart |
| `/dashboard/manager/hostels` (+ `/new`, `/[id]/edit`, `/[id]/rooms`) | Manager | My hostels, create/edit, rooms and seats |
| `/dashboard/manager/bookings` | Manager | Applications inbox: approve / reject / complete |
| `/dashboard/manager/payments` | Manager | Payments for own hostels + revenue |
| `/dashboard/admin` | Admin | Platform stats + chart |
| `/dashboard/admin/users` | Admin | Role change, block / unblock |
| `/dashboard/admin/hostels` | Admin | Approve / reject / feature / deactivate / delete listings |
| `/dashboard/admin/bookings` | Admin | All bookings with transitions |
| `/dashboard/admin/payments` | Admin | All payments + revenue |
| `/dashboard/profile` | Any logged-in user | Own profile |
| `/payment/success`, `/payment/cancel` | Student | Stripe return pages |
| `/unauthorized`, any unknown URL | Public | 403 and 404 pages |

---

## 5. Booking flow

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
   -> Success page re-fetches the booking until PAID        (the webhook is the source of truth)
   -> Stay ends / checkout (manager marks COMPLETED)        Booking: COMPLETED, Seat: AVAILABLE
```

- **Allowed transitions shown in the UI:** `PENDING → APPROVED / REJECTED / CANCELLED` (or edit while pending), `APPROVED → PAID / CANCELLED / EXPIRED`, `PAID → COMPLETED`. Any other transition is rejected by the API and surfaced as an error toast.
- **Double-booking protection** lives on the server: row-locked transactions plus PostgreSQL partial unique indexes (`one_active_booking_per_seat`, `one_active_booking_per_student`). The client only reflects the resulting `409` messages.

---

## 6. Demo accounts

The backend seed script creates these accounts (run `npx prisma db seed` in the repository root first):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@nestseat.com` | `Admin@123` |
| Manager | `manager@nestseat.com` | `Manager@123` |
| Student | `student@nestseat.com` | `Student@123` |

The login page has one-click **quick-fill** buttons for these three accounts. Additional seeded students use `student2@nestseat.com` … `student7@nestseat.com` with password `Student@123`.

The seed also creates six approved hostels (two featured), rooms with auto-generated seats in every state, bookings across every status with matching payments, and a couple of reviews — so every dashboard has real-looking data immediately.

---

## 7. Design decisions

### Approval before payment (the main design decision)

In a real hostel the manager wants to check whether an applicant fits (gender type, university, move-in date) before taking money. If the student paid first and the manager rejected the application, the platform would have to issue refunds. SeatLagbe therefore **approves first and then gives the student a 24-hour payment window**:

- Approving an application reserves the seat (`RESERVED`) and sets `paymentDeadline = now + 24 hours`; other pending applications for that seat are auto-rejected.
- If the student does not pay in time, the booking becomes `EXPIRED` and the seat returns to `AVAILABLE` automatically.
- If the student pays in time, Stripe's signed webhook marks the booking `PAID` and the seat `OCCUPIED`.

**Why this is still "pay before confirmation":** the seat is not confirmed for the stay until the payment is verified. The only thing approval reserves is a temporary, expiring option to pay. This avoids refunds in the MVP while still requiring online payment before a booking is confirmed.

**Trade-off:** a seat can stay `RESERVED` for up to 24 hours while other applicants for it were auto-rejected. If the approved student abandons checkout, those applicants have to apply again after expiry. That is acceptable for the MVP because expiry is evaluated lazily on the server (viewing a booking, applying, approving, paying or editing seats), so the seat is released as soon as anyone touches it after the deadline.

### Token storage: `localStorage` + `Authorization: Bearer`

The client (Vercel) and server (Render/Railway) live on different domains, where `httpOnly` cookies need `SameSite=None` and can be blocked by browsers as third-party cookies, breaking the live demo. The frontend therefore stores the JWT in `localStorage` and sends it as `Authorization: Bearer <token>` on every request.

The trade-off is that `localStorage` is readable by JavaScript, so an XSS bug could expose the token. Mitigations: React escapes output by default, the app never uses `dangerouslySetInnerHTML` with user content, tokens expire after 7 days, and the server re-checks `isBlocked` and the user's current `role` from the database on every request. A future upgrade is an `httpOnly` refresh-token cookie plus a short-lived access token kept in memory.

### Other notable client decisions

- **Webhook as the source of truth:** the success page never trusts the redirect. It shows "Confirming your payment…" and polls `GET /bookings/:id` until the booking is `PAID` (or explains why it cannot be paid).
- **Client-side route guard is UX only:** `dashboard/layout.tsx` restores the session via `/auth/me`, shows a spinner while doing so, and redirects using `?redirect=` or `/unauthorized`. All real security is enforced by the API; hidden buttons are never treated as protection.
- **Zod schemas mirror the server:** forms validate move-in dates, durations, prices, room capacity and profile URLs with the same rules as the API, so users get errors under fields before a request is made; the server still re-validates everything.
- **No extra data library:** a small `useFetch` hook plus `AuthContext` keeps the data flow easy to explain and debug. Mutations call the API directly and then `refetch()`.
- **URL as state for public search:** listing filters, sort and page live in query params so searches can be shared and the back button behaves as expected. Dashboard list filters use local state to keep the client components simple.
- **`<img>` instead of `next/image`:** hostel and avatar images are arbitrary user-supplied URLs; plain image tags avoid remote-domain configuration while an `onError` handler hides broken images.
- **Google login is optional:** when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is empty, the Google provider and button are not rendered and email/password auth works normally.

---

## 8. Running locally

### Prerequisites

- Node.js 20+ (Node 24 tested) and npm
- The SeatLagbe backend running (default `http://localhost:5000/api/v1`) with PostgreSQL migrated and seeded — see [`../README.md`](../README.md)
- Optional: a Google OAuth Web Client ID to test Google login
- Optional: Stripe test keys configured on the backend to test payment (test card `4242 4242 4242 4242`)

### Steps

```bash
# 1. Start the backend first (from the repository root)
npm install
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
npx prisma db seed
npm run dev                 # API on http://localhost:5000

# 2. In this folder (frontend/)
npm install

# 3. Create your local env file
#    macOS/Linux:
cp .env.example .env.local
#    Windows PowerShell:
#    Copy-Item .env.example .env.local
#    Then edit .env.local (see the table below)

# 4. Start the dev server
npm run dev                 # client on http://localhost:3000
```

Open `http://localhost:3000`. Make sure the backend's `CLIENT_URL` is `http://localhost:3000` so CORS and Stripe return URLs point back to the client.

### Environment variables (`frontend/.env.local`)

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the API including the `/api/v1` prefix, e.g. `http://localhost:5000/api/v1` (deployed: `https://<server>/api/v1`). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | No | Same Google OAuth Web Client ID as the server's `GOOGLE_CLIENT_ID`. Leave empty to disable Google login; the rest of the app works normally. |

> Only `NEXT_PUBLIC_*` variables are exposed to the browser — never put secrets such as Stripe or JWT keys in this project.

### Testing the payment pages

For the full Stripe redirect flow, run the Stripe CLI against the backend webhook (`stripe listen --forward-to localhost:5000/api/v1/payments/webhook`) and set the printed `whsec_...` as `STRIPE_WEBHOOK_SECRET` on the server. Without Stripe keys, clicking **Pay now** shows a clear "payment provider not configured" toast and the cancel page can still be opened directly at `/payment/cancel?bookingId=<id>` for an approved booking.

### Scripts and quality checks

```bash
npm run dev        # start the development server
npm run typecheck  # TypeScript check (tsc --noEmit)
npm run build      # production build
npm start          # serve the production build
```

### Deployment notes

- **Vercel:** live site: `https://seatlagbe-frontend.vercel.app` (project `seatlagbe-frontend`, Root Directory set to `frontend` in the `seatache` repository, auto-deployed from `main`). Environment variables set for production, preview and development: `NEXT_PUBLIC_API_URL=https://seatlagbe-api.vercel.app/api/v1` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (same client ID as the server). `NEXT_PUBLIC_*` values are read at build time, so set them before building — changing an env var requires a redeploy. To set up a fresh project, import this `frontend/` folder as the project root, add both variables in Project Settings → Environment Variables, and redeploy.
- **Backend:** the server's production `CLIENT_URL` is set to `https://seatlagbe-frontend.vercel.app` (no trailing slash) so CORS allows the live site and Stripe returns to it. Update `CLIENT_URL` and redeploy the API if the client origin changes.
- **Google:** add `https://seatlagbe-frontend.vercel.app` (and `http://localhost:3000` for local development) to the OAuth client's Authorized JavaScript origins for Google sign-in to work on the live site.

---

## 9. Future improvements (out of scope for the MVP)

- **Monthly recurring rent collection** after the first payment (currently only the first month's rent + admission fee is collected through Stripe Checkout).
- **Local payment methods** such as bKash or Nagad alongside Stripe, plus automatic refunds for late or failed payments.
- **Stronger token handling:** short-lived access tokens in memory with `httpOnly`, `Secure`, `SameSite` refresh-token cookies to remove the `localStorage` XSS trade-off.
- **Real image uploads** (for example Cloudinary/S3) instead of pasting image URLs, with drag-and-drop ordering and cover selection.
- **Notifications:** in-app and email/SMS alerts for approvals, rejections, payment deadlines and expiry reminders.
- **Real-time chat** between students and managers, and a public Q&A section on hostel pages.
- **More student tools:** saved hostels/wishlist, roommate matching, meal management, and a compare view for shortlisted hostels.
- **Reviews beyond the bonus:** manager replies, report/moderation tools, and review sorting/filtering.
- **Admin insights:** revenue reports with CSV export, payout tracking, audit logs for role changes and blocks.
- **Automated booking completion** after the stay end date (currently the manager marks a `PAID` booking `COMPLETED`).
- **Multi-manager hostel ownership** and staff accounts for large hostels.
- **Automated end-to-end tests** (Playwright) for the booking, approval and payment flows, and a CI pipeline running typecheck + build on every pull request.
- **Offline-friendly PWA / native mobile app** for students on low-bandwidth connections.
