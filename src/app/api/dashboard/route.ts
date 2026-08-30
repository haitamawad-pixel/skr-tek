import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { countPendingOnboarding } from "@/lib/import/employees";
import { validateCognosExport } from "@/lib/export/cognos";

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

  const salaryCostPeriods = await prisma.salaryCostSourceFile.findMany({
    orderBy: [{ year: "desc" }, { month: "desc" }],
    take: 6,
    select: { year: true, month: true, recordCount: true },
  });

  const recentImports = await prisma.importRun.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  let cognosIssues = 0;
  const latestSalary = salaryCostPeriods[0];
  if (latestSalary) {
    const validation = await validateCognosExport(
      latestSalary.month,
      latestSalary.year
    );
    if (!("error" in validation)) {
      cognosIssues = validation.missingEmployees.filter(
        (m) =>
          m.reason === "not_in_master" ||
          m.reason === "missing_global_id" ||
          m.reason === "missing_from_cognos_input"
      ).length;
    }
  }

  return NextResponse.json({
    employeeCount,
    pendingOnboarding,
    vacationPeriods,
    salaryCostPeriods,
    cognosIssues,
    recentImports,
    lastScanAt: settings?.lastScanAt,
    dataRoot: settings?.dataRoot,
  });
}
