import { NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { runEmployeeSync } from "@/lib/import/scanner";

/** סנכרון אוטומטי/ידני — רק רשימת עובדים */
export async function POST() {
  const session = await getSession();
  if (!session.isLoggedIn || !canManage(session.role)) {
    return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  }

  const result = await runEmployeeSync();
  return NextResponse.json(result);
}
