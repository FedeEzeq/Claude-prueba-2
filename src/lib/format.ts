export function formatMoney(amountMinor: number, currency: string): string {
  const locale = currency === "ARS" ? "es-AR" : currency === "EUR" ? "es-ES" : "en-US";
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amountMinor / 100);
}

export function formatDateTime(d: Date | string): string {
  const dd = typeof d === "string" ? new Date(d) : d;
  return dd.toLocaleString("es-AR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
