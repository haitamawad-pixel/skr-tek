import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions, type SessionData } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json();
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");

  if (!username || !password) {
    return NextResponse.json({ error: "נדרש שם משתמש וסיסמה" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json({ error: "שם משתמש או סיסמה שגויים" }, { status: 401 });
  }

  const response = NextResponse.json({
    username: user.username,
    role: user.role,
  });

  const session = await getIronSession<SessionData>(
    request,
    response,
    sessionOptions
  );
  session.userId = user.id;
  session.username = user.username;
  session.role = user.role;
  session.isLoggedIn = true;
  await session.save();

  return response;
}
