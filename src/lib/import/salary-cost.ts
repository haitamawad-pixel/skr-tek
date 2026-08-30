import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import type { ParsedInputFile } from "@/lib/file-patterns";
import { parseSalaryCostRows } from "./salary-cost-rows";

export async function importSalaryCostFile(
  filePath: string,
  fileName: string,
  period: ParsedInputFile
) {
  try {
    const rows = await parseSalaryCostRows(filePath);
    const count = rows.length;

    await prisma.salaryCostSourceFile.upsert({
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
        fileType: FileType.SALARY_COST,
        filePath,
        fileName,
        year: period.year,
        month: period.month,
        status: ImportStatus.SUCCESS,
        recordCount: count,
        message: `דוח עלות שכר נקלט — ${count} עובדים`,
      },
    });

    return { ok: true, count };
  } catch (err) {
    const message = err instanceof Error ? err.message : "שגיאה בקליטה";
    await prisma.importRun.create({
      data: {
        fileType: FileType.SALARY_COST,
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
