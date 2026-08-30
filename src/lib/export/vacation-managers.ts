import fs from "fs/promises";
import path from "path";
import XlsxPopulate from "xlsx-populate";
import { prisma } from "@/lib/db";
import {
  getDataRoot,
  getUserPersonalExportPath,
  sanitizeFileName,
  vacationManagerExportDir,
  vacationManagerExportFileName,
} from "@/lib/paths";
import { formatPeriodPassword } from "@/lib/file-patterns";
import { VACATION_OUTPUT_HEADERS } from "@/lib/import/vacation";

const HOURS_FACTOR = 8.6;

export interface EmployeeWithoutManager {
  employeeNumber: string;
  firstName: string;
  lastName: string;
}

export interface VacationExportValidation {
  ok: boolean;
  employeesWithoutManager: EmployeeWithoutManager[];
  managerCount: number;
  recordCount: number;
}

export interface VacationExportResult {
  files: Array<{ manager: string; path: string; employeeCount: number }>;
  personalCopies: Array<{ manager: string; path: string }>;
  exportDir: string;
  password: string;
  skippedManagers: number;
}

export async function validateVacationExport(
  month: number,
  year: number
): Promise<VacationExportValidation | { error: string }> {
  const records = await prisma.vacationBalance.findMany({
    where: { month, year },
  });

  if (records.length === 0) {
    return { error: `לא נקלטו נתוני חופשות לחודש ${month}/${year}` };
  }

  const withoutManager = records.filter((r) => !r.manager?.trim());
  const managers = new Set(
    records.filter((r) => r.manager?.trim()).map((r) => r.manager.trim())
  );

  return {
    ok: withoutManager.length === 0,
    employeesWithoutManager: withoutManager.map((r) => ({
      employeeNumber: r.employeeNumber,
      firstName: r.firstName,
      lastName: r.lastName,
    })),
    managerCount: managers.size,
    recordCount: records.length,
  };
}

export async function exportVacationReportsByManager(
  month: number,
  year: number,
  options: {
    force?: boolean;
    encrypt?: boolean;
    userId?: string;
  } = {}
): Promise<VacationExportResult | { error: string; validation?: VacationExportValidation }> {
  const validation = await validateVacationExport(month, year);
  if ("error" in validation) {
    return { error: validation.error };
  }

  if (!validation.ok && !options.force) {
    return {
      error:
        "נמצאו עובדים ללא מנהל. לא הופק דוח. אשר «הפק בכל זאת» ליצירת דוחות שגויים.",
      validation,
    };
  }

  const records = await prisma.vacationBalance.findMany({
    where: { month, year },
    orderBy: [{ manager: "asc" }, { employeeNumber: "asc" }],
  });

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
  const exportDir = path.join(
    dataRoot,
    vacationManagerExportDir(year)
  );
  await fs.mkdir(exportDir, { recursive: true });

  const password = formatPeriodPassword(month, year);
  const encrypt = options.encrypt ?? true;
  const byManager = new Map<string, typeof records>();

  for (const record of records) {
    const key = record.manager?.trim() || "ללא מנהל";
    if (!byManager.has(key)) byManager.set(key, []);
    byManager.get(key)!.push(record);
  }

  const personalRoot =
    options.userId ? await getUserPersonalExportPath(options.userId) : null;
  let personalSubDir: string | null = null;
  if (personalRoot) {
    personalSubDir = path.join(
      personalRoot,
      vacationManagerExportDir(year)
    );
    await fs.mkdir(personalSubDir, { recursive: true });
  }

  const files: VacationExportResult["files"] = [];
  const personalCopies: VacationExportResult["personalCopies"] = [];
  let skippedManagers = 0;

  for (const [manager, managerRows] of byManager) {
    if (managerRows.length === 0) {
      skippedManagers++;
      continue;
    }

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

      sheet.cell(row, 1).value(r.manager || "ללא מנהל");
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

    const fileName = vacationManagerExportFileName(manager, month, year);
    const outPath = path.join(exportDir, fileName);
    const outputOptions = encrypt ? { password } : undefined;
    const buffer = await workbook.outputAsync(outputOptions);
    await fs.writeFile(outPath, buffer);

    files.push({
      manager,
      path: outPath,
      employeeCount: managerRows.length,
    });

    if (personalSubDir) {
      const personalPath = path.join(personalSubDir, fileName);
      await fs.writeFile(personalPath, buffer);
      personalCopies.push({ manager, path: personalPath });
    }
  }

  return {
    files,
    personalCopies,
    exportDir,
    password: encrypt ? password : "",
    skippedManagers,
  };
}
