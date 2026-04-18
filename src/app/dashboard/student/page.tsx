import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StudentDashboard() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/student");
  if (session.user.role !== "STUDENT") {
    return <div className="card p-6">Solo estudiantes.</div>;
  }

  const bookings = await db.booking.findMany({
    where: { studentId: session.user.id },
    include: { slot: true, tutor: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Mis clases</h1>
      <div className="mt-4 grid gap-3">
        {bookings.map((b) => (
          <div key={b.id} className="card p-4 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-medium">{b.tutor.user.name}</div>
              <div className="text-sm text-slate-500">{formatDateTime(b.slot.startsAt)}</div>
            </div>
            <div className="text-sm">
              <span className="badge bg-slate-100 text-slate-700">{b.paymentMethod}</span>{" "}
              <PaymentBadge status={b.paymentStatus} />
            </div>
            <div className="text-sm font-medium">{formatMoney(b.amount, b.currency)}</div>
            {b.paymentStatus === "PAID" ? (
              <Link href={`/session/${b.id}`} className="btn-primary">Entrar</Link>
            ) : (
              <Link href={`/pay/${b.id}`} className="btn-secondary">Pagar</Link>
            )}
          </div>
        ))}
        {bookings.length === 0 && <p className="text-slate-500">Todavía no tenés reservas.</p>}
      </div>
    </div>
  );
}

function PaymentBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PAID: "bg-emerald-100 text-emerald-800",
    PENDING: "bg-amber-100 text-amber-800",
    FAILED: "bg-rose-100 text-rose-800",
    REFUNDED: "bg-slate-200 text-slate-800",
  };
  return <span className={`badge ${map[status] ?? "bg-slate-100 text-slate-700"}`}>{status}</span>;
}
