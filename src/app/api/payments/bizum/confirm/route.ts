import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// Admin-only: mark a pending Bizum booking as PAID after verifying the transfer.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { bookingId, action } = (await req.json()) as {
    bookingId: string;
    action: "confirm" | "reject";
  };
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
  if (booking.paymentMethod !== "BIZUM") {
    return NextResponse.json({ error: "No es una reserva Bizum" }, { status: 400 });
  }

  const status = action === "confirm" ? "PAID" : "FAILED";
  await db.booking.update({
    where: { id: booking.id },
    data: { paymentStatus: status, paymentRef: `BIZUM-${status}-${Date.now()}` },
  });
  await db.payment.upsert({
    where: { bookingId: booking.id },
    update: { status },
    create: {
      bookingId: booking.id,
      method: "BIZUM",
      amount: booking.amount,
      currency: booking.currency,
      status,
    },
  });
  if (status === "PAID") {
    await db.whiteboardSession.upsert({
      where: { bookingId: booking.id },
      update: {},
      create: { bookingId: booking.id },
    });
  }
  if (status === "FAILED") {
    // Free the slot so another student can take it.
    await db.slot.update({ where: { id: booking.slotId }, data: { booked: false } });
  }
  return NextResponse.json({ ok: true });
}
