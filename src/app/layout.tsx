import "./globals.css";
import type { Metadata, Viewport } from "next";
import Providers from "./providers";
import Nav from "@/components/Nav";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Tutoring Agency",
  description: "Book online tutors, pay, and learn on a shared whiteboard.",
  manifest: "/manifest.webmanifest",
  icons: [{ rel: "icon", url: "/icon.svg" }],
  appleWebApp: { capable: true, title: "Tutoring", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#2b74ff",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  return (
    <html lang="es">
      <body>
        <Providers>
          <Nav session={session} />
          <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
