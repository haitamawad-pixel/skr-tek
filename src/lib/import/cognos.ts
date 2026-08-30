import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import type { ParsedInputFile } from "@/lib/file-patterns";
import { parseCognosInputRows } from "./cognos-input";

export async function importCognosFile(
  filePath: string,
  fileName: string,
  period: ParsedInputFile
) {
  try {
    const rows = await parseCognosInputRows(filePath);
    const count = rows.length;

    await prisma.cognosSourceFile.upsert({
      where: { year_month: { year: period.year, month: period.month } },
      create: {
        year: period.year,
        month: period.month,
        filePath,
        recordCount: count,
      },
      update: { filePath, recordCount: count },
    });

    await prisma.importRun.create({
      data: {
        fileType: FileType.COGNOS,
        filePath,
        fileName,
        year: period.year,
        month: period.month,
        status: ImportStatus.SUCCESS,
        recordCount: count,
        message: `קובץ COGNOS נקלט — ${count} שורות`,
      },
    });

    return { ok: true, count };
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
