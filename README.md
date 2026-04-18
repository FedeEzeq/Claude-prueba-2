# Tutoring Agency

Webapp (installable PWA) for an online tutoring agency:

- Tutors publish free time slots.
- Students browse tutors, book slots, pay with **MercadoPago** (Argentina) or **Bizum** (Spain).
- Once paid, student and tutor meet on a **real-time collaborative whiteboard**.
- **Dashboards**: sales by currency and payment method, plus per-tutor session summary.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Prisma + SQLite (dev) — switch to Postgres for prod by changing `provider` in `prisma/schema.prisma`
- NextAuth (credentials)
- Socket.IO on a custom Node server for the whiteboard
- PWA manifest — installable on mobile/desktop, no separate native build

## Getting started

```bash
cp .env.example .env
npm install
npx prisma db push
npm run seed
npm run dev
# open http://localhost:3000
```

Seeded accounts:

| Role    | Email                | Password      |
|---------|----------------------|---------------|
| Admin   | admin@example.com    | admin1234     |
| Tutor   | sofia@example.com    | tutor1234     |
| Tutor   | diego@example.com    | tutor1234     |
| Tutor   | lucia@example.com    | tutor1234     |
| Student | ana@example.com (AR) | student1234   |
| Student | marc@example.com (ES)| student1234   |

## Payments

### MercadoPago (Argentina)

Set `MP_ACCESS_TOKEN` in `.env` from your MercadoPago developer app. The booking
flow creates a Preference and redirects the student to `init_point`; MP calls
`/api/payments/mercadopago/webhook` to confirm. Without the token, the pay page
shows a "Confirm (mock)" button so you can test the full flow locally.

### Bizum (Spain)

Bizum has no direct online-merchant API. Two options:

1. **Manual confirmation (default)** — the student sees the Bizum phone number
   and a unique concept code, sends the payment from their banking app, and an
   admin confirms it in the admin dashboard. Configure `BIZUM_PHONE` and
   `BIZUM_MERCHANT_NAME` in `.env`.
2. **Gateway** — to accept Bizum automatically, contract a gateway (Redsys,
   Stripe, Adyen) and replace `src/lib/payments/bizum.ts` with the gateway SDK
   call. The rest of the flow (booking lifecycle, webhook -> `paymentStatus`)
   stays the same.

## Whiteboard

`server.js` starts Next.js and a Socket.IO server on the same HTTP port.
Clients connect to `/api/socket` with their `sessionId` (the booking id).
Strokes are broadcast to the room and can be persisted with
`POST /api/whiteboard/:bookingId` (used by the "Guardar" button).

## Deploy notes

- Serverless platforms without long-lived sockets (eg. default Vercel) can't
  host the whiteboard. Deploy the Node server (Fly.io, Render, Railway, a VM,
  or Vercel with a dedicated socket service) so WebSockets stay connected.
- Use Postgres in production (`provider = "postgresql"` + `DATABASE_URL`).
- Set `NEXTAUTH_SECRET` to a long random string and `NEXTAUTH_URL` to your
  public URL.

## Project layout

```
prisma/              schema.prisma, seed.ts
server.js            custom Next + Socket.IO server
src/app/             App Router pages + API routes
src/components/      Nav, Whiteboard
src/lib/             db, auth, format, payments/*
public/              PWA manifest + icon
```
