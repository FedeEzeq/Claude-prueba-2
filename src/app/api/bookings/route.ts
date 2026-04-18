import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { createPreference } from "@/lib/payments/mercadopago";

const Schema = z.object({
  slotId: z.string().min(1),
  method: z.enum(["MERCADOPAGO", "BIZUM"]),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });

  const { slotId, method } = parsed.data;

  // Transactional create to avoid double-booking a slot.
  const booking = await db.$transaction(async (tx) => {
    const slot = await tx.slot.findUnique({ where: { id: slotId }, include: { tutor: true } });
    if (!slot) throw new Error("Horario no encontrado");
    if (slot.booked) throw new Error("El horario ya fue reservado");
    await tx.slot.update({ where: { id: slot.id }, data: { booked: true } });
    return tx.booking.create({
      data: {
        studentId: session.user.id,
        tutorId: slot.tutor.id,
        slotId: slot.id,
        amount: slot.tutor.hourlyRate,
        currency: slot.tutor.currency,
        paymentMethod: method,
        paymentStatus: "PENDING",
      },
    });
  }).catch((e: Error) => ({ error: e.message } as const));

  if ("error" in booking) return NextResponse.json({ error: booking.error }, { status: 409 });

  if (method === "MERCADOPAGO") {
    const origin = new URL(req.url).origin;
    try {
      const pref = await createPreference({
        bookingId: booking.id,
        title: "Clase particular",
        unitPriceMinor: booking.amount,
        currency: booking.currency,
        payerEmail: session.user.email ?? "",
        baseUrl: origin,
      });
      return NextResponse.json({ bookingId: booking.id, redirectUrl: pref.redirectUrl });
    } catch (e: any) {
      return NextResponse.json({ bookingId: booking.id, redirectUrl: `/pay/${booking.id}?error=${encodeURIComponent(e.message)}` });
    }
  }
  // Bizum: redirect to our instructions page.
  return NextResponse.json({ bookingId: booking.id, redirectUrl: `/pay/${booking.id}` });
}
