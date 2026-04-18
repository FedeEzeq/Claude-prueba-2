import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const Schema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "TUTOR") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });

  const profile = await db.tutorProfile.findUnique({ where: { userId: session.user.id } });
  if (!profile) return NextResponse.json({ error: "Sin perfil" }, { status: 400 });

  const startsAt = new Date(parsed.data.startsAt);
  const endsAt = new Date(parsed.data.endsAt);
  if (endsAt <= startsAt) {
    return NextResponse.json({ error: "Horario inválido" }, { status: 400 });
  }
  if (startsAt < new Date()) {
    return NextResponse.json({ error: "El horario debe ser a futuro" }, { status: 400 });
  }

  const slot = await db.slot.create({
    data: { tutorId: profile.id, startsAt, endsAt },
  });
  return NextResponse.json({ slot });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "TUTOR") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID requerido" }, { status: 400 });
  const slot = await db.slot.findUnique({ where: { id }, include: { tutor: true } });
  if (!slot || slot.tutor.userId !== session.user.id) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  if (slot.booked) return NextResponse.json({ error: "Horario reservado" }, { status: 400 });
  await db.slot.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
