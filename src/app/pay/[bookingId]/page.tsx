import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import { bizumInstructions } from "@/lib/payments/bizum";
import { isMercadoPagoLive } from "@/lib/payments/mercadopago";
import MockConfirmButton from "./MockConfirmButton";

export const dynamic = "force-dynamic";

export default async function PayPage({ params }: { params: { bookingId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/pay/${params.bookingId}`);

  const booking = await db.booking.findUnique({
    where: { id: params.bookingId },
    include: { slot: true, tutor: { include: { user: true } }, student: true },
  });
  if (!booking) return notFound();
  if (booking.studentId !== session.user.id && session.user.role !== "ADMIN") return notFound();

  if (booking.paymentStatus === "PAID") {
    return (
      <div className="mx-auto max-w-xl card p-6 mt-6">
        <h1 className="text-2xl font-semibold">Pago confirmado ✓</h1>
        <p className="text-slate-600 mt-1">Tu clase con <b>{booking.tutor.user.name}</b> está reservada para <b>{formatDateTime(booking.slot.startsAt)}</b>.</p>
        <a className="btn-primary mt-4 inline-block" href={`/session/${booking.id}`}>Entrar a la pizarra</a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl card p-6 mt-6">
      <h1 className="text-2xl font-semibold">Pago</h1>
      <div className="mt-4 grid gap-1 text-sm">
        <div><span className="text-slate-500">Tutor:</span> <b>{booking.tutor.user.name}</b></div>
        <div><span className="text-slate-500">Horario:</span> <b>{formatDateTime(booking.slot.startsAt)}</b></div>
        <div><span className="text-slate-500">Total:</span> <b>{formatMoney(booking.amount, booking.currency)}</b></div>
        <div><span className="text-slate-500">Método:</span> <b>{booking.paymentMethod}</b></div>
      </div>

      {booking.paymentMethod === "MERCADOPAGO" && (
        <div className="mt-6">
          {isMercadoPagoLive() ? (
            <p className="text-sm text-slate-600">
              Te redirigimos al checkout de MercadoPago. Si no sucedió automáticamente, recargá la reserva desde <a className="text-brand-600" href="/dashboard/student">Mis clases</a>.
            </p>
          ) : (
            <>
              <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                Modo prueba: <b>MP_ACCESS_TOKEN</b> no está configurado. Usá el botón de abajo para simular el pago.
              </div>
              <MockConfirmButton bookingId={booking.id} />
            </>
          )}
        </div>
      )}

      {booking.paymentMethod === "BIZUM" && (
        <BizumBlock bookingId={booking.id} amount={booking.amount} currency={booking.currency} />
      )}
    </div>
  );
}

function BizumBlock({ bookingId, amount, currency }: { bookingId: string; amount: number; currency: string }) {
  const info = bizumInstructions(amount, currency, bookingId);
  return (
    <div className="mt-6 space-y-3">
      <div className="rounded-md bg-brand-50 border border-brand-100 p-4 text-sm">
        <div className="font-medium text-brand-900">Pagá con Bizum a:</div>
        <div className="mt-2 grid grid-cols-2 gap-y-1">
          <div className="text-slate-500">Beneficiario</div><div className="font-medium">{info.merchant}</div>
          <div className="text-slate-500">Teléfono</div><div className="font-medium">{info.phone}</div>
          <div className="text-slate-500">Importe</div><div className="font-medium">{info.amount} {info.currency}</div>
          <div className="text-slate-500">Concepto</div><div className="font-medium">{info.concept}</div>
        </div>
        <p className="text-xs text-slate-600 mt-3">{info.note}</p>
      </div>
      <div className="text-sm text-slate-600">
        Una vez enviado el Bizum, tu reserva queda <b>PENDIENTE</b> hasta que un administrador la confirme.
        Podés ver el estado en <a className="text-brand-600" href="/dashboard/student">Mis clases</a>.
      </div>
    </div>
  );
}
