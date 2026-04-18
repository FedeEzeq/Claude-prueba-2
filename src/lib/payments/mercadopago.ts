// MercadoPago integration.
// Live mode: if MP_ACCESS_TOKEN is set we create a real Preference via REST and
// redirect the user to `init_point`. Payment confirmation then arrives on the
// webhook (/api/payments/mercadopago/webhook).
// Mock mode: if MP_ACCESS_TOKEN is not set, the client-side pay page shows a
// "Confirm (mock)" button that calls /api/payments/mercadopago/mock-confirm to
// mark the booking PAID. Useful for local development.

type PreferenceInput = {
  bookingId: string;
  title: string;
  unitPriceMinor: number;
  currency: string;
  payerEmail: string;
  baseUrl: string;
};

export function isMercadoPagoLive() {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

export async function createPreference(input: PreferenceInput) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) {
    return { mock: true as const, redirectUrl: `/pay/${input.bookingId}?mock=1` };
  }
  const body = {
    items: [
      {
        title: input.title,
        quantity: 1,
        unit_price: input.unitPriceMinor / 100,
        currency_id: input.currency,
      },
    ],
    payer: { email: input.payerEmail },
    external_reference: input.bookingId,
    notification_url: `${input.baseUrl}/api/payments/mercadopago/webhook`,
    back_urls: {
      success: `${input.baseUrl}/dashboard/student?paid=1`,
      failure: `${input.baseUrl}/dashboard/student?paid=0`,
      pending: `${input.baseUrl}/dashboard/student?paid=pending`,
    },
    auto_return: "approved",
  };
  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`MercadoPago error: ${res.status} ${text}`);
  }
  const json = (await res.json()) as { id: string; init_point: string };
  return { mock: false as const, preferenceId: json.id, redirectUrl: json.init_point };
}

export async function fetchPayment(paymentId: string) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return null;
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return (await res.json()) as {
    id: number;
    status: string;
    external_reference: string;
    transaction_amount: number;
    currency_id: string;
  };
}
