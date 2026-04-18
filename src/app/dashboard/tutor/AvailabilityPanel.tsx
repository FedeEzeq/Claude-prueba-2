"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Slot = { id: string; startsAt: string; endsAt: string; booked: boolean };

export default function AvailabilityPanel({ slots }: { slots: Slot[] }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("18:00");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addSlot(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!date) {
      setErr("Elegí fecha.");
      return;
    }
    setBusy(true);
    const startsAt = new Date(`${date}T${time}:00`);
    const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);
    const res = await fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }),
    });
    setBusy(false);
    const j = await res.json();
    if (!res.ok) {
      setErr(j.error ?? "No se pudo crear el horario.");
      return;
    }
    router.refresh();
  }

  async function removeSlot(id: string) {
    if (!confirm("¿Eliminar este horario?")) return;
    const res = await fetch(`/api/availability?id=${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">Mi disponibilidad</h2>
      <form onSubmit={addSlot} className="card p-4 mt-3 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <div className="text-slate-600 mb-1">Fecha</div>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="text-sm">
          <div className="text-slate-600 mb-1">Hora</div>
          <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <button className="btn-primary" disabled={busy}>{busy ? "..." : "Agregar hora"}</button>
        {err && <p className="text-sm text-red-600 w-full">{err}</p>}
      </form>

      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {slots.map((s) => (
          <div key={s.id} className="card p-3 flex items-center justify-between">
            <div>
              <div className="font-medium">{new Date(s.startsAt).toLocaleString("es-AR", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
              <div className="text-xs text-slate-500">{s.booked ? "Reservado" : "Libre"}</div>
            </div>
            {!s.booked && (
              <button onClick={() => removeSlot(s.id)} className="btn-ghost text-red-600">Eliminar</button>
            )}
          </div>
        ))}
        {slots.length === 0 && <p className="text-slate-500">Sin horarios cargados.</p>}
      </div>
    </section>
  );
}
