import { NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { exportVacationReportsByManager } from "@/lib/export/vacation-managers";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session.isLoggedIn || !canManage(session.role)) {
    return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  }

  const body = await request.json();
  const month = parseInt(String(body.month), 10);
  const year = parseInt(String(body.year), 10);

  if (!month || month < 1 || month > 12 || !year || year < 2000) {
    return NextResponse.json({ error: "חודש ושנה לא תקינים" }, { status: 400 });
  }

  const result = await exportVacationReportsByManager(month, year);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result);
}
