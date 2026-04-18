import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";

const Schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(200),
  role: z.enum(["STUDENT", "TUTOR"]),
  country: z.enum(["AR", "ES"]),
  bio: z.string().max(500).optional(),
  subjects: z.string().max(200).optional(),
  hourlyRate: z.coerce.number().int().min(0).optional(),
  currency: z.enum(["ARS", "EUR"]).optional(),
});

export async function POST(req: Request) {
  const json = await req.json();
  const parsed = Schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { name, email, password, role, country, bio, subjects, hourlyRate, currency } = parsed.data;
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: "Email ya registrado" }, { status: 409 });

  const hash = await bcrypt.hash(password, 10);
  const user = await db.user.create({
    data: { email, name, password: hash, role, country },
  });
  if (role === "TUTOR") {
    await db.tutorProfile.create({
      data: {
        userId: user.id,
        bio: bio ?? "",
        subjects: subjects ?? "",
        hourlyRate: hourlyRate ?? 0,
        currency: currency ?? (country === "AR" ? "ARS" : "EUR"),
      },
    });
  }
  return NextResponse.json({ ok: true });
}
