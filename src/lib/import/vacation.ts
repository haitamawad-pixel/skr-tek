import XlsxPopulate, { type Sheet } from "xlsx-populate";
import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import {
  cellNumber,
  cellString,
  parseVacationFileName,
} from "@/lib/paths";

export interface VacationRow {
  manager: string;
  employeeNumber: string;
  lastName: string;
  firstName: string;
  department: string;
  annualVacationQuota: number | null;
  vacationBalanceStart: number | null;
  monthlyCreditHours: number | null;
  monthlyUsageHours: number | null;
  hourlyRate: number | null;
  vacationBalanceEndDays: number | null;
}

export const VACATION_OUTPUT_HEADERS = [
  "מנהל",
  "מספר עובד",
  "שם משפחה",
  "שם פרטי",
  "מחלקה",
  "מכסת חופש שנתית",
  "יתרת חופשים ליום (ראשון לחודש מבוקש)",
  "זיכוי חודשי בשעות",
  "ניצול חופש חודש (נוכחי) בשעות",
  "תעריף שעה",
  "יתרת חופשה ליום (סוף חודש מבוקש) בימים",
  "יתרת חופשה ליום (סוף חודש מבוקש) בשעות",
  "יתרת חופשה ליום (סוף חודש מבוקש) בשקלים",
];

export function readVacationRowsFromSheet(sheet: Sheet): VacationRow[] {
  const rows: VacationRow[] = [];
  let row = 2;

  while (row <= 5000) {
    const employeeNumber = cellString(sheet.cell(row, 3).value());
    if (!employeeNumber) {
      if (row > 2 && !cellString(sheet.cell(row, 2).value())) break;
      row++;
      continue;
    }

    const summaries = cellString(sheet.cell(row, 1).value());
    if (summaries && !cellString(sheet.cell(row, 3).value())) {
      row++;
      continue;
    }

    rows.push({
      manager: cellString(sheet.cell(row, 2).value()),
      employeeNumber,
      lastName: cellString(sheet.cell(row, 4).value()),
      firstName: cellString(sheet.cell(row, 5).value()),
      department: cellString(sheet.cell(row, 6).value()),
      annualVacationQuota: cellNumber(sheet.cell(row, 7).value()),
      vacationBalanceStart: cellNumber(sheet.cell(row, 8).value()),
      monthlyCreditHours: cellNumber(sheet.cell(row, 10).value()),
      monthlyUsageHours: cellNumber(sheet.cell(row, 11).value()),
      hourlyRate: cellNumber(sheet.cell(row, 12).value()),
      vacationBalanceEndDays: cellNumber(sheet.cell(row, 13).value()),
    });
    row++;
  }

  return rows;
}

export async function importVacationFile(filePath: string, fileName: string) {
  const period = parseVacationFileName(fileName);
  if (!period) {
    await prisma.importRun.create({
      data: {
        fileType: FileType.VACATION_UTILIZATION,
        filePath,
        fileName,
        status: ImportStatus.FAILED,
        message: "שם קובץ לא תואם: דוח ניצול חופשות MMYYYY",
      },
    });
    return { ok: false, error: "שם קובץ לא תואם" };
  }

  try {
    const workbook = await XlsxPopulate.fromFileAsync(filePath);
    const sheet = workbook.sheet(0);
    const rows = readVacationRowsFromSheet(sheet);

    if (rows.length === 0) {
      await prisma.importRun.create({
        data: {
          fileType: FileType.VACATION_UTILIZATION,
          filePath,
          fileName,
          year: period.year,
          month: period.month,
          status: ImportStatus.FAILED,
          message: "לא נמצאו שורות נתונים בקובץ",
        },
      });
      return { ok: false, error: "לא נמצאו שורות" };
    }

    await prisma.$transaction([
      prisma.vacationBalance.deleteMany({
        where: { year: period.year, month: period.month },
      }),
      prisma.vacationBalance.createMany({
        data: rows.map((r) => ({
          year: period.year,
          month: period.month,
          manager: r.manager,
          employeeNumber: r.employeeNumber,
          lastName: r.lastName,
          firstName: r.firstName,
          department: r.department || null,
          annualVacationQuota: r.annualVacationQuota,
          vacationBalanceStart: r.vacationBalanceStart,
          monthlyCreditHours: r.monthlyCreditHours,
          monthlyUsageHours: r.monthlyUsageHours,
          hourlyRate: r.hourlyRate,
          vacationBalanceEndDays: r.vacationBalanceEndDays,
          sourceFilePath: filePath,
        })),
      }),
      prisma.vacationSourceFile.upsert({
        where: {
          year_month: { year: period.year, month: period.month },
        },
        create: {
          year: period.year,
          month: period.month,
          filePath,
        },
        update: { filePath },
      }),
      prisma.importRun.create({
        data: {
          fileType: FileType.VACATION_UTILIZATION,
          filePath,
          fileName,
          year: period.year,
          month: period.month,
          status: ImportStatus.SUCCESS,
          recordCount: rows.length,
          message: `נקלטו ${rows.length} רשומות חופשות`,
        },
      }),
    ]);

    return { ok: true, count: rows.length, period };
  } catch (err) {
    const message = err instanceof Error ? err.message : "שגיאה בקליטה";
    await prisma.importRun.create({
      data: {
        fileType: FileType.VACATION_UTILIZATION,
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
