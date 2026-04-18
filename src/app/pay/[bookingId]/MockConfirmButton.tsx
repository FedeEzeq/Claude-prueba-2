"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MockConfirmButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    const res = await fetch(`/api/payments/mercadopago/mock-confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
  }

  return (
    <button onClick={confirm} disabled={busy} className="btn-primary w-full mt-3">
      {busy ? "Confirmando..." : "Confirmar (mock)"}
    </button>
  );
}
