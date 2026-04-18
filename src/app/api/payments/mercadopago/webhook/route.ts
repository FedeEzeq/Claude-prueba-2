import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchPayment } from "@/lib/payments/mercadopago";

// MercadoPago notifications arrive as query params (topic/id) or as JSON
// Webhook v2 payloads. We accept both and look up the external_reference
// (= booking.id) to update the booking status.
export async function POST(req: Request) {
  const url = new URL(req.url);
  let paymentId = url.searchParams.get("id") || url.searchParams.get("data.id");
  try {
    const body = await req.json();
    paymentId = paymentId || body?.data?.id || body?.id;
  } catch {}
  if (!paymentId) return NextResponse.json({ ok: true });

  const payment = await fetchPayment(String(paymentId));
  if (!payment?.external_reference) return NextResponse.json({ ok: true });

  const booking = await db.booking.findUnique({ where: { id: payment.external_reference } });
  if (!booking) return NextResponse.json({ ok: true });

  const status = payment.status === "approved" ? "PAID" : payment.status === "rejected" ? "FAILED" : "PENDING";

  await db.booking.update({
    where: { id: booking.id },
    data: { paymentStatus: status, paymentRef: String(payment.id) },
  });
  await db.payment.upsert({
    where: { bookingId: booking.id },
    update: { status, externalId: String(payment.id) },
    create: {
      bookingId: booking.id,
      method: "MERCADOPAGO",
      amount: booking.amount,
      currency: booking.currency,
      status,
      externalId: String(payment.id),
    },
  });

  if (status === "PAID") {
    await db.whiteboardSession.upsert({
      where: { bookingId: booking.id },
      update: {},
      create: { bookingId: booking.id },
    });
  }

  return NextResponse.json({ ok: true });
}

export async function GET(req: Request) {
  return POST(req);
}
