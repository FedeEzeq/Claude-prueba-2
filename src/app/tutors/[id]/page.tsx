import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TutorDetailPage({ params }: { params: { id: string } }) {
  const tutor = await db.tutorProfile.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { name: true, country: true } },
      slots: {
        where: { booked: false, startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
      },
    },
  });
  if (!tutor) return notFound();

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="card p-6 md:col-span-2">
        <h1 className="text-2xl font-semibold">{tutor.user.name}</h1>
        <p className="text-sm text-slate-500">
          {tutor.user.country === "AR" ? "Argentina" : tutor.user.country === "ES" ? "España" : "—"}
        </p>
        <p className="mt-3 text-slate-700 whitespace-pre-line">{tutor.bio}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {tutor.subjects.split(",").filter(Boolean).map((s) => (
            <span key={s} className="badge bg-slate-100 text-slate-700">{s.trim()}</span>
          ))}
        </div>
      </div>
      <div className="card p-6">
        <h2 className="font-semibold">Tarifa</h2>
        <p className="text-3xl font-bold text-brand-700 mt-2">
          {formatMoney(tutor.hourlyRate, tutor.currency)}
        </p>
        <p className="text-xs text-slate-500">por clase de 1 hora</p>
      </div>

      <div className="md:col-span-3">
        <h2 className="text-xl font-semibold mb-3">Horarios libres</h2>
        {tutor.slots.length === 0 ? (
          <p className="text-slate-500">Este tutor no tiene horarios libres por el momento.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {tutor.slots.map((s) => (
              <div key={s.id} className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{formatDateTime(s.startsAt)}</div>
                  <div className="text-xs text-slate-500">1 hora</div>
                </div>
                <Link href={`/book/${s.id}`} className="btn-primary text-sm">Reservar</Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
