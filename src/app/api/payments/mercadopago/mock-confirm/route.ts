import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// Dev helper: when MP_ACCESS_TOKEN isn't configured we let the student
// click "Confirm" to mark the booking PAID. Disabled when live keys are set.
export async function POST(req: Request) {
  if (process.env.MP_ACCESS_TOKEN) {
    return NextResponse.json({ error: "Mock desactivado en modo live" }, { status: 400 });
  }
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { bookingId } = await req.json();
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
  if (booking.studentId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  await db.booking.update({
    where: { id: booking.id },
    data: { paymentStatus: "PAID", paymentRef: `MOCK-${Date.now()}` },
  });
  await db.payment.upsert({
    where: { bookingId: booking.id },
    update: { status: "PAID", externalId: `MOCK-${Date.now()}` },
    create: {
      bookingId: booking.id,
      method: "MERCADOPAGO",
      amount: booking.amount,
      currency: booking.currency,
      status: "PAID",
      externalId: `MOCK-${Date.now()}`,
    },
  });
  await db.whiteboardSession.upsert({
    where: { bookingId: booking.id },
    update: {},
    create: { bookingId: booking.id },
  });
  return NextResponse.json({ ok: true });
}
