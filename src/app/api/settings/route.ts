import { NextResponse } from "next/server";
import { getSession, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureDataDirs } from "@/lib/import/scanner";

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
  }

  const settings = await prisma.appSettings.findUnique({
    where: { id: "default" },
  });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { personalExportPath: true, role: true },
  });

  return NextResponse.json({
    dataRoot: settings?.dataRoot,
    scanHour: settings?.scanHour,
    personalExportPath: user?.personalExportPath,
    isAdmin: user?.role === "ADMIN",
  });
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
  }

  const body = await request.json();

  if (body.personalExportPath !== undefined) {
    const personalExportPath = String(body.personalExportPath).trim();
    const user = await prisma.user.update({
      where: { id: session.userId },
      data: { personalExportPath: personalExportPath || null },
    });
    return NextResponse.json({
      personalExportPath: user.personalExportPath,
    });
  }

  if (!isAdmin(session.role)) {
    return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  }

  const dataRoot = String(body.dataRoot ?? "").trim();
  const scanHour = parseInt(String(body.scanHour), 10);

  if (!dataRoot) {
    return NextResponse.json({ error: "נתיב נתונים נדרש" }, { status: 400 });
  }

  const settings = await prisma.appSettings.update({
    where: { id: "default" },
    data: {
      dataRoot,
      scanHour: Number.isFinite(scanHour) ? Math.min(23, Math.max(0, scanHour)) : 8,
    },
  });

  await ensureDataDirs();

  return NextResponse.json(settings);
}
