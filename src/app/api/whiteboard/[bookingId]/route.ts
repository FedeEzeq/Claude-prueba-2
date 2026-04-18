import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: { bookingId: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const booking = await db.booking.findUnique({
    where: { id: params.bookingId },
    include: { tutor: true },
  });
  if (!booking) return NextResponse.json({ error: "No encontrada" }, { status: 404 });
  const allowed =
    booking.studentId === session.user.id ||
    booking.tutor.userId === session.user.id ||
    session.user.role === "ADMIN";
  if (!allowed) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const { strokes } = await req.json();
  await db.whiteboardSession.upsert({
    where: { bookingId: booking.id },
    update: { strokes: JSON.stringify(strokes ?? []) },
    create: { bookingId: booking.id, strokes: JSON.stringify(strokes ?? []) },
  });
  return NextResponse.json({ ok: true });
}
