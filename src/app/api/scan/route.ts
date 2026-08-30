import { NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { runScan } from "@/lib/import/scanner";

export async function POST() {
  const session = await getSession();
  if (!session.isLoggedIn || !canManage(session.role)) {
    return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  }

  const result = await runScan();
  return NextResponse.json(result);
}
