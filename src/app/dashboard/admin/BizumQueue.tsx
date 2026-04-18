"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = { id: string; student: string; tutor: string; when: string; amount: string };

export default function BizumQueue({ items }: { items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function act(bookingId: string, action: "confirm" | "reject") {
    setBusy(bookingId);
    const res = await fetch("/api/payments/bizum/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, action }),
    });
    setBusy(null);
    if (res.ok) router.refresh();
  }

  if (items.length === 0) {
    return <p className="text-slate-500 mt-3">No hay pagos Bizum pendientes.</p>;
  }
  return (
    <div className="mt-3 grid gap-2">
      {items.map((it) => (
        <div key={it.id} className="card p-3 flex flex-wrap items-center gap-3 text-sm">
          <div className="flex-1 min-w-0">
            <div className="font-medium">{it.student} → {it.tutor}</div>
            <div className="text-slate-500">{it.when}</div>
          </div>
          <div>{it.amount}</div>
          <div className="flex gap-2">
            <button onClick={() => act(it.id, "confirm")} disabled={busy === it.id} className="btn-primary">
              Confirmar
            </button>
            <button onClick={() => act(it.id, "reject")} disabled={busy === it.id} className="btn-secondary text-red-600">
              Rechazar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
