import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
  }

  const employees = await prisma.employee.findMany({
    orderBy: { employeeNumber: "asc" },
    include: { onboarding: true },
  });

  return NextResponse.json(employees);
}
