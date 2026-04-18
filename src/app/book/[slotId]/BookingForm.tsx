"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BookingForm({ slotId, defaultMethod }: { slotId: string; defaultMethod: "MERCADOPAGO" | "BIZUM" }) {
  const router = useRouter();
  const [method, setMethod] = useState<"MERCADOPAGO" | "BIZUM">(defaultMethod);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId, method }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error ?? "No se pudo crear la reserva.");
      setBusy(false);
      return;
    }
    if (json.redirectUrl) {
      window.location.href = json.redirectUrl;
    } else {
      router.push(`/pay/${json.bookingId}`);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Método de pago</legend>
        <label className={`flex items-center gap-3 border rounded-md p-3 cursor-pointer ${method === "MERCADOPAGO" ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
          <input type="radio" name="method" value="MERCADOPAGO" checked={method === "MERCADOPAGO"}
            onChange={() => setMethod("MERCADOPAGO")} />
          <div>
            <div className="font-medium">MercadoPago</div>
            <div className="text-xs text-slate-500">Tarjetas, dinero en cuenta (Argentina).</div>
          </div>
        </label>
        <label className={`flex items-center gap-3 border rounded-md p-3 cursor-pointer ${method === "BIZUM" ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
          <input type="radio" name="method" value="BIZUM" checked={method === "BIZUM"}
            onChange={() => setMethod("BIZUM")} />
          <div>
            <div className="font-medium">Bizum</div>
            <div className="text-xs text-slate-500">Transferencia desde tu banco (España).</div>
          </div>
        </label>
      </fieldset>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Reservando..." : "Reservar y pagar"}
      </button>
    </form>
  );
}
