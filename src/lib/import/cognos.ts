import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import type { ParsedInputFile } from "@/lib/file-patterns";
import { parseCognosReferenceIds } from "./cognos-reference";

export async function importCognosFile(
  filePath: string,
  fileName: string,
  period: ParsedInputFile
) {
  try {
    const referenceIds = await parseCognosReferenceIds(filePath);
    const count = referenceIds.size;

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
        recordCount: count,
        message: `קובץ COGNOS נקלט — ${count} מזהים גלובליים`,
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
