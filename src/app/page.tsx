import Link from "next/link";

export default function Home() {
  return (
    <div className="grid gap-10 py-6 md:grid-cols-2 md:items-center">
      <div>
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
          Clases particulares online, sin fricción.
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Elegí un tutor, reservá su horario libre, pagá con MercadoPago (AR) o Bizum (ES) y
          conectate a una pizarra compartida para tu clase.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/tutors" className="btn-primary">Ver tutores</Link>
          <Link href="/register" className="btn-secondary">Crear cuenta</Link>
        </div>
        <ul className="mt-8 grid gap-3 text-sm text-slate-600">
          <li>✔ Reserva instantánea sobre horarios reales del tutor.</li>
          <li>✔ Pagos locales: MercadoPago para Argentina, Bizum para España.</li>
          <li>✔ Pizarra online en tiempo real para alumno y tutor.</li>
          <li>✔ Dashboards de ventas y sesiones dictadas por tutor.</li>
        </ul>
      </div>
      <div className="card p-6">
        <h3 className="font-semibold">Cómo funciona</h3>
        <ol className="mt-3 space-y-3 text-sm text-slate-700">
          <li><b>1.</b> Creá una cuenta de estudiante (o iniciá sesión).</li>
          <li><b>2.</b> Buscá un tutor y elegí uno de sus horarios libres.</li>
          <li><b>3.</b> Pagá con MercadoPago o Bizum según tu país.</li>
          <li><b>4.</b> A la hora de la clase, entrá a la sala y trabajá sobre la pizarra.</li>
        </ol>
      </div>
    </div>
  );
}
