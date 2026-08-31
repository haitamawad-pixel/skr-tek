import { NextResponse } from "next/server";
import { getSession, canManage } from "@/lib/auth";
import { runReportImport } from "@/lib/import/scanner";
import type { InputFileKind } from "@/lib/file-patterns";

const REPORT_KINDS: InputFileKind[] = ["vacation", "salary_cost", "cognos"];

/** קליטה יזומה — דוחות חודשיים מתיקיית קלט */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session.isLoggedIn || !canManage(session.role)) {
    return NextResponse.json({ error: "אין הרשאה" }, { status: 403 });
  }

  let kinds: InputFileKind[] = REPORT_KINDS;

  try {
    const body = await request.json();
    if (body.kind && typeof body.kind === "string") {
      kinds = [body.kind as InputFileKind];
    } else if (Array.isArray(body.kinds)) {
      kinds = body.kinds as InputFileKind[];
    }
  } catch {
    // body ריק — קליטת כל הדוחות
  }

  const valid = kinds.filter((k) => REPORT_KINDS.includes(k));
  if (valid.length === 0) {
    return NextResponse.json(
      { error: "סוג קליטה לא תקין — חופשות, עלות שכר או COGNOS" },
      { status: 400 }
    );
  }

  const result = await runReportImport(valid);
  return NextResponse.json(result);
}
