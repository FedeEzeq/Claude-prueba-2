// Bizum integration.
// Bizum does NOT provide a direct online-merchant API. Shops usually accept it
// through a gateway (Redsys, Stripe, Adyen). This module implements a manual
// confirmation flow: the student sees the Bizum phone number and amount,
// sends the transfer from their banking app, then an admin reviews it in the
// admin dashboard and confirms. Replace with gateway SDK once contracted.

export function bizumInstructions(amountMinor: number, currency: string, bookingRef: string) {
  const phone = process.env.BIZUM_PHONE || "+34 600 000 000";
  const merchant = process.env.BIZUM_MERCHANT_NAME || "Tutoring Agency";
  return {
    merchant,
    phone,
    amount: (amountMinor / 100).toFixed(2),
    currency,
    concept: `TUT-${bookingRef.slice(0, 8).toUpperCase()}`,
    note: "Enviar Bizum al número indicado e incluir el código como concepto. El pago se confirmará al validarlo el equipo.",
  };
}
