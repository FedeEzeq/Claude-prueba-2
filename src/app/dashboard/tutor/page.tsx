import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import AvailabilityPanel from "./AvailabilityPanel";

export const dynamic = "force-dynamic";

export default async function TutorDashboard() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/tutor");
  if (session.user.role !== "TUTOR") {
    return <div className="card p-6">Solo tutores.</div>;
  }

  const profile = await db.tutorProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      slots: { orderBy: { startsAt: "asc" } },
      bookings: {
        include: { slot: true, student: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!profile) return <div className="card p-6">Perfil de tutor no encontrado.</div>;

  const now = new Date();
  const paid = profile.bookings.filter((b) => b.paymentStatus === "PAID");
  const upcoming = paid.filter((b) => b.slot.startsAt > now);
  const past = paid.filter((b) => b.slot.startsAt <= now);
  const earnings = paid.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Sesiones pagas" value={String(paid.length)} />
        <StatCard label="Próximas" value={String(upcoming.length)} />
        <StatCard label="Dictadas" value={String(past.length)} />
        <StatCard label="Ingresos totales" value={formatMoney(earnings, profile.currency)} />
      </div>

      <section>
        <h2 className="text-xl font-semibold">Próximas clases</h2>
        <div className="mt-3 grid gap-2">
          {upcoming.map((b) => (
            <div key={b.id} className="card p-4 flex items-center gap-3">
              <div className="flex-1">
                <div className="font-medium">{b.student.name}</div>
                <div className="text-sm text-slate-500">{formatDateTime(b.slot.startsAt)}</div>
              </div>
              <Link href={`/session/${b.id}`} className="btn-primary">Entrar a la pizarra</Link>
            </div>
          ))}
          {upcoming.length === 0 && <p className="text-slate-500">No tenés próximas clases.</p>}
        </div>
      </section>

      <AvailabilityPanel slots={profile.slots.map((s) => ({
        id: s.id,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
        booked: s.booked,
      }))} />

      <section>
        <h2 className="text-xl font-semibold">Historial</h2>
        <div className="mt-3 grid gap-2">
          {past.map((b) => (
            <div key={b.id} className="card p-4 flex items-center gap-3">
              <div className="flex-1">
                <div className="font-medium">{b.student.name}</div>
                <div className="text-sm text-slate-500">{formatDateTime(b.slot.startsAt)}</div>
              </div>
              <div className="text-sm">{formatMoney(b.amount, b.currency)}</div>
            </div>
          ))}
          {past.length === 0 && <p className="text-slate-500">Sin clases dictadas aún.</p>}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
