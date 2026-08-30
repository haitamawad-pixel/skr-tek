import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { countPendingOnboarding } from "@/lib/import/employees";

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
  }

  const settings = await prisma.appSettings.findUnique({
    where: { id: "default" },
  });

  const employeeCount = await prisma.employee.count();
  const pendingOnboarding = await countPendingOnboarding();
  const vacationPeriods = await prisma.vacationBalance.groupBy({
    by: ["year", "month"],
    _count: { _all: true },
    orderBy: [{ year: "desc" }, { month: "desc" }],
    take: 6,
  });

  const recentImports = await prisma.importRun.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  return NextResponse.json({
    employeeCount,
    pendingOnboarding,
    vacationPeriods,
    recentImports,
    lastScanAt: settings?.lastScanAt,
    dataRoot: settings?.dataRoot,
  });
}
