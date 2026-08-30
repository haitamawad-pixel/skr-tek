import { NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
  }

  const { id } = await params;
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: { onboarding: true },
  });

  if (!employee) {
    return NextResponse.json({ error: "עובד לא נמצא" }, { status: 404 });
  }

  return NextResponse.json(employee);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session.isLoggedIn || !canManage(session.role)) {
    return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();

  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) {
    return NextResponse.json({ error: "עובד לא נמצא" }, { status: 404 });
  }

  const data = {
    salaryAfterProbation: Boolean(body.salaryAfterProbation),
    salaryAmount: body.salaryAfterProbation
      ? parseFloat(String(body.salaryAmount))
      : null,
    salaryEffectiveMonth: body.salaryAfterProbation
      ? parseInt(String(body.salaryEffectiveMonth), 10)
      : null,
    salaryEffectiveYear: body.salaryAfterProbation
      ? parseInt(String(body.salaryEffectiveYear), 10)
      : null,
    persistenceBonus: Boolean(body.persistenceBonus),
    persistenceInstallments: body.persistenceBonus
      ? parseInt(String(body.persistenceInstallments), 10)
      : null,
    persistenceAmount: body.persistenceBonus
      ? parseFloat(String(body.persistenceAmount))
      : null,
    persistenceIntervalMonths: body.persistenceBonus
      ? parseInt(String(body.persistenceIntervalMonths), 10)
      : null,
    friendReferral: Boolean(body.friendReferral),
    referrerName: body.friendReferral ? String(body.referrerName ?? "") : null,
    referralBonusAmount: body.friendReferral
      ? parseFloat(String(body.referralBonusAmount))
      : null,
    referralIntervalMonths: body.friendReferral
      ? parseInt(String(body.referralIntervalMonths), 10)
      : null,
    completedAt: new Date(),
  };

  const onboarding = await prisma.onboardingAnswer.upsert({
    where: { employeeId: id },
    create: { employeeId: id, ...data },
    update: data,
  });

  return NextResponse.json(onboarding);
}
