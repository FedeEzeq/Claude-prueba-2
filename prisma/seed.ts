import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@example.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin1234";

  const adminHash = await bcrypt.hash(adminPassword, 10);
  await db.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, name: "Admin", password: adminHash, role: "ADMIN" },
  });

  const tutorsData = [
    {
      email: "sofia@example.com",
      name: "Sofía Pérez",
      country: "AR",
      bio: "Matemática y Física para secundaria y primeros años de universidad.",
      subjects: "Matemática,Física,Álgebra",
      hourlyRate: 500000, // ARS 5,000.00 in minor units
      currency: "ARS",
    },
    {
      email: "diego@example.com",
      name: "Diego Martín",
      country: "ES",
      bio: "Programación, algoritmos y preparación de entrevistas técnicas.",
      subjects: "Programación,Python,Algoritmos",
      hourlyRate: 2500, // EUR 25.00
      currency: "EUR",
    },
    {
      email: "lucia@example.com",
      name: "Lucía Gómez",
      country: "ES",
      bio: "Inglés C1/C2, preparación IELTS y Cambridge.",
      subjects: "Inglés,IELTS,Cambridge",
      hourlyRate: 2000,
      currency: "EUR",
    },
  ];

  for (const t of tutorsData) {
    const hash = await bcrypt.hash("tutor1234", 10);
    const user = await db.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        email: t.email,
        name: t.name,
        password: hash,
        role: "TUTOR",
        country: t.country,
      },
    });
    const profile = await db.tutorProfile.upsert({
      where: { userId: user.id },
      update: { bio: t.bio, subjects: t.subjects, hourlyRate: t.hourlyRate, currency: t.currency },
      create: {
        userId: user.id,
        bio: t.bio,
        subjects: t.subjects,
        hourlyRate: t.hourlyRate,
        currency: t.currency,
      },
    });

    // Create 6 upcoming slots (next 6 week-days at 18:00 local) if none exist.
    const existing = await db.slot.count({ where: { tutorId: profile.id } });
    if (existing === 0) {
      const now = new Date();
      for (let i = 1; i <= 6; i++) {
        const start = new Date(now);
        start.setDate(start.getDate() + i);
        start.setHours(18, 0, 0, 0);
        const end = new Date(start);
        end.setHours(19, 0, 0, 0);
        await db.slot.create({
          data: { tutorId: profile.id, startsAt: start, endsAt: end },
        });
      }
    }
  }

  const studentHash = await bcrypt.hash("student1234", 10);
  await db.user.upsert({
    where: { email: "ana@example.com" },
    update: {},
    create: {
      email: "ana@example.com",
      name: "Ana Student",
      password: studentHash,
      role: "STUDENT",
      country: "AR",
    },
  });
  await db.user.upsert({
    where: { email: "marc@example.com" },
    update: {},
    create: {
      email: "marc@example.com",
      name: "Marc Student",
      password: studentHash,
      role: "STUDENT",
      country: "ES",
    },
  });

  console.log("Seed complete.");
  console.log(`Admin:   ${adminEmail} / ${adminPassword}`);
  console.log("Tutors:  sofia@example.com / tutor1234 (and diego@, lucia@)");
  console.log("Students: ana@example.com / student1234 (AR), marc@example.com / student1234 (ES)");
}

main().finally(() => db.$disconnect());
