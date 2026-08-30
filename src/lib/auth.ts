import { getIronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";

export interface SessionData {
  userId: string;
  username: string;
  role: Role;
  isLoggedIn: boolean;
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET ?? "skr-tek-dev-secret-change-in-production",
  cookieName: "skr-tek-session",
  cookieOptions: {
    // ב-dev/preview על http — secure חייב להיות false כדי שה-cookie יישמר
    secure: process.env.COOKIE_SECURE === "true",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

export function canManage(role: Role) {
  return role === Role.ADMIN || role === Role.ACCOUNTANT;
}

export function isAdmin(role: Role) {
  return role === Role.ADMIN;
}
