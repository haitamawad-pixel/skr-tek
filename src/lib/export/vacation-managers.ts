import fs from "fs/promises";
import path from "path";
import XlsxPopulate from "xlsx-populate";
import { prisma } from "@/lib/db";
import {
  formatPeriodPassword,
  getDataRoot,
  sanitizeFileName,
  vacationExportDir,
} from "@/lib/paths";
import { VACATION_OUTPUT_HEADERS } from "@/lib/import/vacation";

const HOURS_FACTOR = 8.6;

export interface VacationExportResult {
  files: Array<{ manager: string; path: string; employeeCount: number }>;
  exportDir: string;
  password: string;
}

export async function exportVacationReportsByManager(
  month: number,
  year: number
): Promise<VacationExportResult | { error: string }> {
  const records = await prisma.vacationBalance.findMany({
    where: { month, year },
    orderBy: [{ manager: "asc" }, { employeeNumber: "asc" }],
  });

  if (records.length === 0) {
    return { error: `לא נקלטו נתוני חופשות לחודש ${month}/${year}` };
  }

  const source = await prisma.vacationSourceFile.findUnique({
    where: { year_month: { year, month } },
  });

  if (!source?.filePath) {
    return { error: "לא נמצא קובץ מקור לשמירה על עיצוב. קלוט דוח חופשות קודם." };
  }

  try {
    await fs.access(source.filePath);
  } catch {
    return { error: "קובץ מקור לא נמצא בנתיב השמור" };
  }

  const dataRoot = await getDataRoot();
  const relativeDir = vacationExportDir(year, month);
  const exportDir = path.join(dataRoot, relativeDir);
  await fs.mkdir(exportDir, { recursive: true });

  const password = formatPeriodPassword(month, year);
  const byManager = new Map<string, typeof records>();

  for (const record of records) {
    const key = record.manager || "ללא מנהל";
    if (!byManager.has(key)) byManager.set(key, []);
    byManager.get(key)!.push(record);
  }

  const files: VacationExportResult["files"] = [];

  for (const [manager, managerRows] of byManager) {
    const workbook = await XlsxPopulate.fromFileAsync(source.filePath);
    const sheet = workbook.sheet(0);

    for (let col = 1; col <= VACATION_OUTPUT_HEADERS.length; col++) {
      sheet.cell(1, col).value(VACATION_OUTPUT_HEADERS[col - 1]);
    }

    let clearRow = 2;
    while (clearRow <= 5000) {
      const val = sheet.cell(clearRow, 3).value();
      if (!val && clearRow > 2) break;
      for (let col = 1; col <= 20; col++) {
        sheet.cell(clearRow, col).value(undefined);
      }
      clearRow++;
      if (clearRow > 500) break;
    }

    let row = 2;
    for (const r of managerRows) {
      const balanceDays = r.vacationBalanceEndDays ?? 0;
      const hourlyRate = r.hourlyRate ?? 0;
      const balanceHours = balanceDays * HOURS_FACTOR;
      const balanceShekels = hourlyRate * balanceHours;

      sheet.cell(row, 1).value(r.manager);
      sheet.cell(row, 2).value(r.employeeNumber);
      sheet.cell(row, 3).value(r.lastName);
      sheet.cell(row, 4).value(r.firstName);
      sheet.cell(row, 5).value(r.department ?? "");
      sheet.cell(row, 6).value(r.annualVacationQuota);
      sheet.cell(row, 7).value(r.vacationBalanceStart);
      sheet.cell(row, 8).value(r.monthlyCreditHours);
      sheet.cell(row, 9).value(r.monthlyUsageHours);
      sheet.cell(row, 10).value(r.hourlyRate);
      sheet.cell(row, 11).value(r.vacationBalanceEndDays);
      sheet.cell(row, 12).value(balanceHours);
      sheet.cell(row, 13).value(balanceShekels);
      row++;
    }

    const safeName = sanitizeFileName(manager);
    const outPath = path.join(exportDir, `${safeName}.xlsx`);
    const buffer = await workbook.outputAsync({ password });
    await fs.writeFile(outPath, buffer);

    files.push({
      manager,
      path: outPath,
      employeeCount: managerRows.length,
    });
  }

  return { files, exportDir, password };
}
