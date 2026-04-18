import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import BizumQueue from "./BizumQueue";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/admin");
  if (session.user.role !== "ADMIN") {
    return <div className="card p-6">Solo administradores.</div>;
  }

  const [paid, pending, tutors] = await Promise.all([
    db.booking.findMany({
      where: { paymentStatus: "PAID" },
      include: { slot: true, student: true, tutor: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.booking.findMany({
      where: { paymentStatus: "PENDING", paymentMethod: "BIZUM" },
      include: { slot: true, student: true, tutor: { include: { user: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.tutorProfile.findMany({
      include: {
        user: { select: { name: true } },
        bookings: { where: { paymentStatus: "PAID" }, include: { slot: true } },
      },
    }),
  ]);

  // Sales totals by currency (mixed-currency businesses shouldn't sum into one number).
  const totalsByCurrency = paid.reduce<Record<string, { count: number; sum: number }>>((acc, b) => {
    const key = b.currency;
    acc[key] = acc[key] ?? { count: 0, sum: 0 };
    acc[key].count += 1;
    acc[key].sum += b.amount;
    return acc;
  }, {});

  // Sales totals by method.
  const totalsByMethod = paid.reduce<Record<string, { count: number; sumByCurrency: Record<string, number> }>>((acc, b) => {
    acc[b.paymentMethod] = acc[b.paymentMethod] ?? { count: 0, sumByCurrency: {} };
    acc[b.paymentMethod].count += 1;
    acc[b.paymentMethod].sumByCurrency[b.currency] = (acc[b.paymentMethod].sumByCurrency[b.currency] ?? 0) + b.amount;
    return acc;
  }, {});

  const now = new Date();

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Panel administrador</h1>

      <section className="grid gap-4 md:grid-cols-3">
        {Object.entries(totalsByCurrency).map(([cur, v]) => (
          <div key={cur} className="card p-4">
            <div className="text-xs text-slate-500">Ventas {cur}</div>
            <div className="text-2xl font-semibold">{formatMoney(v.sum, cur)}</div>
            <div className="text-xs text-slate-500 mt-1">{v.count} clases pagas</div>
          </div>
        ))}
        {Object.keys(totalsByCurrency).length === 0 && (
          <div className="card p-4 text-slate-500">Aún no hay ventas registradas.</div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Por método de pago</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {Object.entries(totalsByMethod).map(([m, v]) => (
            <div key={m} className="card p-4">
              <div className="font-medium">{m}</div>
              <div className="text-sm text-slate-500">{v.count} transacciones</div>
              <div className="mt-2 text-sm">
                {Object.entries(v.sumByCurrency).map(([cur, sum]) => (
                  <div key={cur}>{formatMoney(sum, cur)}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Resumen por tutor</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-2">Tutor</th>
                <th>Dictadas</th>
                <th>Próximas</th>
                <th>Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {tutors.map((t) => {
                const given = t.bookings.filter((b) => b.slot.startsAt <= now).length;
                const upcoming = t.bookings.filter((b) => b.slot.startsAt > now).length;
                const income = t.bookings.reduce((sum, b) => sum + b.amount, 0);
                return (
                  <tr key={t.id} className="border-t border-slate-200">
                    <td className="py-2">{t.user.name}</td>
                    <td>{given}</td>
                    <td>{upcoming}</td>
                    <td>{formatMoney(income, t.currency)}</td>
                  </tr>
                );
              })}
              {tutors.length === 0 && (
                <tr><td colSpan={4} className="py-3 text-slate-500">Sin tutores.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Cola de Bizum (pendientes)</h2>
        <BizumQueue
          items={pending.map((b) => ({
            id: b.id,
            student: b.student.name,
            tutor: b.tutor.user.name,
            when: formatDateTime(b.slot.startsAt),
            amount: formatMoney(b.amount, b.currency),
          }))}
        />
      </section>

      <section>
        <h2 className="text-xl font-semibold">Últimas ventas</h2>
        <div className="mt-3 grid gap-2">
          {paid.slice(0, 15).map((b) => (
            <div key={b.id} className="card p-3 flex items-center gap-3 text-sm">
              <div className="flex-1">
                <div className="font-medium">{b.student.name} → {b.tutor.user.name}</div>
                <div className="text-slate-500">{formatDateTime(b.slot.startsAt)} · {b.paymentMethod}</div>
              </div>
              <div>{formatMoney(b.amount, b.currency)}</div>
            </div>
          ))}
          {paid.length === 0 && <p className="text-slate-500">Sin ventas aún.</p>}
        </div>
      </section>
    </div>
  );
}
