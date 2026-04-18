import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import BookingForm from "./BookingForm";

export const dynamic = "force-dynamic";

export default async function BookPage({ params }: { params: { slotId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/book/${params.slotId}`);
  if (session.user.role !== "STUDENT") {
    return (
      <div className="card p-6 mt-6">
        <p>Solo los estudiantes pueden reservar clases.</p>
      </div>
    );
  }

  const slot = await db.slot.findUnique({
    where: { id: params.slotId },
    include: { tutor: { include: { user: true } } },
  });
  if (!slot) return notFound();
  if (slot.booked) {
    return (
      <div className="card p-6 mt-6">
        <p>Este horario ya fue reservado.</p>
      </div>
    );
  }

  const defaultMethod = session.user.country === "ES" ? "BIZUM" : "MERCADOPAGO";

  return (
    <div className="mx-auto max-w-xl card p-6 mt-6">
      <h1 className="text-2xl font-semibold">Confirmar reserva</h1>
      <div className="mt-4 grid gap-1 text-sm">
        <div><span className="text-slate-500">Tutor:</span> <b>{slot.tutor.user.name}</b></div>
        <div><span className="text-slate-500">Horario:</span> <b>{formatDateTime(slot.startsAt)}</b></div>
        <div><span className="text-slate-500">Precio:</span> <b>{formatMoney(slot.tutor.hourlyRate, slot.tutor.currency)}</b></div>
      </div>
      <BookingForm slotId={slot.id} defaultMethod={defaultMethod} />
    </div>
  );
}
