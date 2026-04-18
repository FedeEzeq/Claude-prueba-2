import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: "STUDENT" | "TUTOR" | "ADMIN";
      country?: "AR" | "ES" | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "STUDENT" | "TUTOR" | "ADMIN";
    country?: "AR" | "ES" | null;
  }
}
