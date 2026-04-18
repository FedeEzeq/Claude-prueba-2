"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

export default function Nav({ session }: { session: Session | null }) {
  const role = session?.user?.role;
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl flex items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-brand-700">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M3 6l9-3 9 3-9 3-9-3z" fill="currentColor" />
            <path d="M5 8v5c0 2 3 4 7 4s7-2 7-4V8" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          Tutoring Agency
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/tutors" className="btn-ghost">Tutores</Link>
          {role === "STUDENT" && <Link href="/dashboard/student" className="btn-ghost">Mis clases</Link>}
          {role === "TUTOR" && <Link href="/dashboard/tutor" className="btn-ghost">Panel tutor</Link>}
          {role === "ADMIN" && <Link href="/dashboard/admin" className="btn-ghost">Admin</Link>}
          {session ? (
            <>
              <span className="text-slate-500 hidden sm:inline">{session.user?.name}</span>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-secondary">
                Salir
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">Ingresar</Link>
              <Link href="/register" className="btn-primary">Registrarme</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
