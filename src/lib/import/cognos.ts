import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import type { ParsedInputFile } from "@/lib/file-patterns";

export async function importCognosFile(
  filePath: string,
  fileName: string,
  period: ParsedInputFile
) {
  try {
    await prisma.cognosSourceFile.upsert({
      where: { year_month: { year: period.year, month: period.month } },
      create: {
        year: period.year,
        month: period.month,
        filePath,
      },
      update: { filePath },
    });

    await prisma.importRun.create({
      data: {
        fileType: FileType.COGNOS,
        filePath,
        fileName,
        year: period.year,
        month: period.month,
        status: ImportStatus.SUCCESS,
        message: "קובץ COGNOS נקלט — ייצוא תבנית בשלב 3",
      },
    });

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "שגיאה בקליטה";
    await prisma.importRun.create({
      data: {
        fileType: FileType.COGNOS,
        filePath,
        fileName,
        year: period.year,
        month: period.month,
        status: ImportStatus.FAILED,
        message,
      },
    });
    return { ok: false, error: message };
  }
}
