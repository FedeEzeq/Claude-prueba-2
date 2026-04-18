"use client";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await signIn("credentials", { email, password, redirect: false, callbackUrl });
    setBusy(false);
    if (res?.error) setErr("Email o contraseña inválidos.");
    else router.push(res?.url ?? "/");
  }

  return (
    <div className="mx-auto max-w-md card p-6 mt-8">
      <h1 className="text-2xl font-semibold">Ingresar</h1>
      <p className="text-sm text-slate-500 mt-1">Accedé a tu cuenta para reservar o dar clases.</p>
      <form onSubmit={onSubmit} className="mt-5 space-y-3">
        <input className="input" type="email" placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <input className="input" type="password" placeholder="Contraseña" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
      <p className="text-sm text-slate-500 mt-4">
        ¿Sin cuenta? <Link className="text-brand-600" href="/register">Registrate</Link>
      </p>
    </div>
  );
}
