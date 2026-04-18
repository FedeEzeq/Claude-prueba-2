"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "STUDENT" as "STUDENT" | "TUTOR",
    country: "AR" as "AR" | "ES",
    bio: "",
    subjects: "",
    hourlyRate: 0,
    currency: "ARS" as "ARS" | "EUR",
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(typeof json.error === "string" ? json.error : "No se pudo crear la cuenta.");
      setBusy(false);
      return;
    }
    await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    router.push(form.role === "TUTOR" ? "/dashboard/tutor" : "/tutors");
  }

  return (
    <div className="mx-auto max-w-lg card p-6 mt-8">
      <h1 className="text-2xl font-semibold">Crear cuenta</h1>
      <form onSubmit={onSubmit} className="mt-5 grid gap-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            <span className="block text-slate-600 mb-1">Soy</span>
            <select className="input" value={form.role} onChange={(e) => update("role", e.target.value as any)}>
              <option value="STUDENT">Estudiante</option>
              <option value="TUTOR">Tutor</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="block text-slate-600 mb-1">País</span>
            <select className="input" value={form.country} onChange={(e) => {
              const c = e.target.value as "AR" | "ES";
              update("country", c);
              if (form.role === "TUTOR") update("currency", c === "AR" ? "ARS" : "EUR");
            }}>
              <option value="AR">Argentina (MercadoPago)</option>
              <option value="ES">España (Bizum)</option>
            </select>
          </label>
        </div>
        <input className="input" placeholder="Nombre" value={form.name}
          onChange={(e) => update("name", e.target.value)} required />
        <input className="input" type="email" placeholder="Email" value={form.email}
          onChange={(e) => update("email", e.target.value)} required />
        <input className="input" type="password" placeholder="Contraseña (mín. 8 caracteres)"
          value={form.password} onChange={(e) => update("password", e.target.value)} minLength={8} required />

        {form.role === "TUTOR" && (
          <>
            <textarea className="input" rows={3} placeholder="Bio corta"
              value={form.bio} onChange={(e) => update("bio", e.target.value)} />
            <input className="input" placeholder="Materias (separadas por coma)"
              value={form.subjects} onChange={(e) => update("subjects", e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm">
                <span className="block text-slate-600 mb-1">Tarifa por hora (en céntimos/centavos)</span>
                <input className="input" type="number" min={0} value={form.hourlyRate}
                  onChange={(e) => update("hourlyRate", Number(e.target.value))} />
              </label>
              <label className="text-sm">
                <span className="block text-slate-600 mb-1">Moneda</span>
                <select className="input" value={form.currency}
                  onChange={(e) => update("currency", e.target.value as any)}>
                  <option value="ARS">ARS</option>
                  <option value="EUR">EUR</option>
                </select>
              </label>
            </div>
            <p className="text-xs text-slate-500">
              Ej. 500000 = ARS 5.000,00 · 2500 = EUR 25,00
            </p>
          </>
        )}

        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Creando..." : "Crear cuenta"}
        </button>
      </form>
    </div>
  );
}
