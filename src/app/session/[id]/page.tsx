import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import Whiteboard from "@/components/Whiteboard";

export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/session/${params.id}`);

  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: {
      slot: true,
      tutor: { include: { user: true } },
      student: true,
      session: true,
    },
  });
  if (!booking) return notFound();

  const isStudent = booking.studentId === session.user.id;
  const isTutor = booking.tutor.userId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isStudent && !isTutor && !isAdmin) return notFound();

  if (booking.paymentStatus !== "PAID") {
    return (
      <div className="card p-6 mt-6">
        <p>La clase aún no está pagada. El acceso se habilita al confirmarse el pago.</p>
      </div>
    );
  }

  const role = isTutor ? "tutor" : isStudent ? "student" : "admin";
  const wb = booking.session ?? (await db.whiteboardSession.create({ data: { bookingId: booking.id } }));
  const initialStrokes = JSON.parse(wb.strokes || "[]");

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Clase con {isStudent ? booking.tutor.user.name : booking.student.name}</h1>
          <p className="text-sm text-slate-500">{formatDateTime(booking.slot.startsAt)} · Rol: {role}</p>
        </div>
      </div>
      <Whiteboard
        sessionId={booking.id}
        role={role}
        name={session.user.name ?? "Usuario"}
        initialStrokes={initialStrokes}
      />
    </div>
  );
}
