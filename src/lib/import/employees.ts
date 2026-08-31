import XlsxPopulate from "xlsx-populate";
import { prisma } from "@/lib/db";
import { FileType, ImportStatus } from "@prisma/client";
import { cellString } from "@/lib/paths";

function parseExcelDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "number") {
    const excelEpoch = new Date(1899, 11, 30);
    const d = new Date(excelEpoch.getTime() + value * 86400000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "string" && value.trim()) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export async function importEmployeeFile(filePath: string, fileName: string) {
  try {
    const workbook = await XlsxPopulate.fromFileAsync(filePath);
    const sheet = workbook.sheet(0);
    const existingNumbers = new Set(
      (await prisma.employee.findMany({ select: { employeeNumber: true } })).map(
        (e) => e.employeeNumber
      )
    );
    const existingIds = new Set(
      (await prisma.employee.findMany({ select: { idNumber: true } }))
        .map((e) => e.idNumber)
        .filter(Boolean) as string[]
    );

    let row = 2;
    let count = 0;
    let newCount = 0;
    let updatedCount = 0;

    while (row <= 5000) {
      const employeeNumber = cellString(sheet.cell(row, 1).value());
      if (!employeeNumber) {
        if (row > 2 && !cellString(sheet.cell(row, 2).value())) break;
        row++;
        continue;
      }

      const idNumber = cellString(sheet.cell(row, 13).value()) || null;
      const isNew =
        !existingNumbers.has(employeeNumber) &&
        (idNumber ? !existingIds.has(idNumber) : true);

      const data = {
        employeeNumber,
        accountingNumber: cellString(sheet.cell(row, 2).value()) || null,
        lastName: cellString(sheet.cell(row, 3).value()),
        firstName: cellString(sheet.cell(row, 4).value()),
        globalBudgetCode: cellString(sheet.cell(row, 5).value()) || null,
        department: cellString(sheet.cell(row, 6).value()) || null,
        jobCode: cellString(sheet.cell(row, 7).value()) || null,
        employmentStatus: cellString(sheet.cell(row, 8).value()) || null,
        status: cellString(sheet.cell(row, 9).value()) || null,
        startDate: parseExcelDate(sheet.cell(row, 10).value()),
        endDate: parseExcelDate(sheet.cell(row, 11).value()),
        terminationReason: cellString(sheet.cell(row, 12).value()) || null,
        idNumber,
      };

      await prisma.employee.upsert({
        where: { employeeNumber },
        create: data,
        update: data,
      });

      if (isNew) newCount++;
      else updatedCount++;
      existingNumbers.add(employeeNumber);
      if (idNumber) existingIds.add(idNumber);
      count++;
      row++;
    }

    await prisma.importRun.create({
      data: {
        fileType: FileType.EMPLOYEES,
        filePath,
        fileName,
        status: ImportStatus.SUCCESS,
        recordCount: count,
        message: `סנכרון: ${count} עובדים (${newCount} חדשים, ${updatedCount} עודכנו)`,
      },
    });

    return { ok: true, count, newCount };
  } catch (err) {
    const message = err instanceof Error ? err.message : "שגיאה בקליטה";
    await prisma.importRun.create({
      data: {
        fileType: FileType.EMPLOYEES,
        filePath,
        fileName,
        status: ImportStatus.FAILED,
        message,
      },
    });
    return { ok: false, error: message };
  }
}

export async function countPendingOnboarding(): Promise<number> {
  const employees = await prisma.employee.findMany({
    where: { onboarding: null },
    select: { id: true, startDate: true },
  });
  return employees.length;
}
