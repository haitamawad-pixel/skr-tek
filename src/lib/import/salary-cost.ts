import XlsxPopulate from "xlsx-populate";
import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import type { ParsedInputFile } from "@/lib/file-patterns";

export async function importSalaryCostFile(
  filePath: string,
  fileName: string,
  period: ParsedInputFile
) {
  try {
    const workbook = await XlsxPopulate.fromFileAsync(filePath);
    const sheet = workbook.sheet(0);
    let count = 0;
    let row = 2;
    while (row <= 5000) {
      const val = sheet.cell(row, 1).value();
      if (!val && row > 2) break;
      if (val) count++;
      row++;
    }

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
        message: `דוח עלות שכר נקלט — ${count} שורות`,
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
