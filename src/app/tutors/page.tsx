import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TutorsPage() {
  const tutors = await db.tutorProfile.findMany({
    include: {
      user: { select: { name: true, country: true } },
      slots: {
        where: { booked: false, startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 3,
      },
    },
    orderBy: { hourlyRate: "asc" },
  });

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Tutores</h1>
          <p className="text-slate-600">Elegí un tutor y reservá su próximo horario libre.</p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tutors.map((t) => (
          <div key={t.id} className="card p-5 flex flex-col">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold">{t.user.name}</h3>
                <p className="text-xs text-slate-500">
                  {t.user.country === "AR" ? "Argentina" : t.user.country === "ES" ? "España" : "—"}
                </p>
              </div>
              <span className="badge bg-brand-50 text-brand-700">
                {formatMoney(t.hourlyRate, t.currency)}/h
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-600 line-clamp-3">{t.bio}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {t.subjects.split(",").filter(Boolean).map((s) => (
                <span key={s} className="badge bg-slate-100 text-slate-700">{s.trim()}</span>
              ))}
            </div>
            <div className="mt-4 text-xs text-slate-500">
              {t.slots.length > 0 ? `${t.slots.length}+ horario${t.slots.length > 1 ? "s" : ""} libre${t.slots.length > 1 ? "s" : ""}` : "Sin horarios libres"}
            </div>
            <Link href={`/tutors/${t.id}`} className="btn-primary mt-4">Ver horarios</Link>
          </div>
        ))}
        {tutors.length === 0 && <p className="text-slate-500">Aún no hay tutores registrados.</p>}
      </div>
    </div>
  );
}
