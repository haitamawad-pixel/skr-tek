import fs from "fs/promises";
import path from "path";
import XlsxPopulate from "xlsx-populate";
import { prisma } from "@/lib/db";
import { formatPeriodPassword } from "@/lib/file-patterns";
import {
  COGNOS_TEMPLATE_NAME,
  cognosExportFileName,
  getDataRoot,
  getDataPaths,
  getUserPersonalExportPath,
} from "@/lib/paths";
import { parseSalaryCostRows } from "@/lib/import/salary-cost-rows";
import { parseCognosReferenceIds } from "@/lib/import/cognos-reference";
import {
  COGNOS_COLUMN_COUNT,
  CognosCol,
  fillCognosDataRow,
} from "@/lib/export/cognos-template";

export interface CognosMissingEmployee {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  reason: "not_in_master" | "missing_global_id" | "missing_from_cognos_input";
}

export interface CognosExportValidation {
  ok: boolean;
  recordCount: number;
  exportableCount: number;
  missingEmployees: CognosMissingEmployee[];
  hasCognosInput: boolean;
  hasTemplate: boolean;
}

export interface CognosExportResult {
  path: string;
  exportDir: string;
  password: string;
  recordCount: number;
  personalCopyPath?: string;
}

function cognosGlobalId(employee: {
  globalEmployeeNumber: string | null;
  globalBudgetCode: string | null;
  accountingNumber: string | null;
  employeeNumber: string;
  idNumber: string | null;
}): string | null {
  return (
    employee.globalEmployeeNumber?.trim() ||
    employee.globalBudgetCode?.trim() ||
    employee.accountingNumber?.trim() ||
    employee.idNumber?.trim() ||
    employee.employeeNumber.trim() ||
    null
  );
}

export async function validateCognosExport(
  month: number,
  year: number
): Promise<CognosExportValidation | { error: string }> {
  const salarySource = await prisma.salaryCostSourceFile.findUnique({
    where: { year_month: { year, month } },
  });

  if (!salarySource?.filePath) {
    return { error: `לא נקלט דוח עלות שכר לחודש ${month}/${year}` };
  }

  try {
    await fs.access(salarySource.filePath);
  } catch {
    return { error: "קובץ דוח עלות שכר לא נמצא בנתיב השמור" };
  }

  const paths = await getDataPaths();
  const templatePath = path.join(paths.templates, COGNOS_TEMPLATE_NAME);
  let hasTemplate = false;
  try {
    await fs.access(templatePath);
    hasTemplate = true;
  } catch {
    hasTemplate = false;
  }

  const cognosSource = await prisma.cognosSourceFile.findUnique({
    where: { year_month: { year, month } },
  });
  let cognosReferenceIds: Set<string> | null = null;
  let hasCognosInput = false;

  if (cognosSource?.filePath) {
    try {
      await fs.access(cognosSource.filePath);
      cognosReferenceIds = await parseCognosReferenceIds(cognosSource.filePath);
      hasCognosInput = true;
    } catch {
      hasCognosInput = false;
    }
  }

  const salaryRows = await parseSalaryCostRows(salarySource.filePath);
  const employees = await prisma.employee.findMany();
  const byNumber = new Map(employees.map((e) => [e.employeeNumber, e]));

  const missingEmployees: CognosMissingEmployee[] = [];
  let exportableCount = 0;

  for (const row of salaryRows) {
    const master = byNumber.get(row.employeeNumber);
    if (!master) {
      missingEmployees.push({
        employeeNumber: row.employeeNumber,
        firstName: row.firstName,
        lastName: row.lastName,
        reason: "not_in_master",
      });
      continue;
    }

    const globalId = cognosGlobalId(master);
    if (!globalId) {
      missingEmployees.push({
        employeeNumber: row.employeeNumber,
        firstName: master.firstName,
        lastName: master.lastName,
        reason: "missing_global_id",
      });
      continue;
    }

    if (cognosReferenceIds && !cognosReferenceIds.has(globalId)) {
      missingEmployees.push({
        employeeNumber: row.employeeNumber,
        firstName: master.firstName,
        lastName: master.lastName,
        reason: "missing_from_cognos_input",
      });
    }

    exportableCount++;
  }

  const blocking = missingEmployees.filter((m) => m.reason !== "missing_from_cognos_input");

  return {
    ok: blocking.length === 0 && hasTemplate,
    recordCount: salaryRows.length,
    exportableCount,
    missingEmployees,
    hasCognosInput,
    hasTemplate,
  };
}

export async function exportCognosReport(
  month: number,
  year: number,
  options: {
    force?: boolean;
    encrypt?: boolean;
    userId?: string;
  } = {}
): Promise<CognosExportResult | { error: string; validation?: CognosExportValidation }> {
  const validation = await validateCognosExport(month, year);
  if ("error" in validation) {
    return { error: validation.error };
  }

  if (!validation.hasTemplate) {
    return {
      error: `לא נמצאה תבנית ${COGNOS_TEMPLATE_NAME} בתיקייה תבניות`,
      validation,
    };
  }

  const blocking = validation.missingEmployees.filter(
    (m) => m.reason === "not_in_master" || m.reason === "missing_global_id"
  );

  if (blocking.length > 0 && !options.force) {
    return {
      error:
        "נמצאו עובדים חסרים או ללא מזהה גלובלי. תקן או אשר «הפק בכל זאת».",
      validation,
    };
  }

  const salarySource = await prisma.salaryCostSourceFile.findUnique({
    where: { year_month: { year, month } },
  });
  if (!salarySource?.filePath) {
    return { error: "לא נמצא קובץ עלות שכר" };
  }

  const paths = await getDataPaths();
  const templatePath = path.join(paths.templates, COGNOS_TEMPLATE_NAME);
  const salaryRows = await parseSalaryCostRows(salarySource.filePath);
  const employees = await prisma.employee.findMany();
  const byNumber = new Map(employees.map((e) => [e.employeeNumber, e]));

  const vacationByEmployee = await prisma.vacationBalance.findMany({
    where: { month, year },
    select: { employeeNumber: true, monthlyUsageHours: true },
  });
  const vacationHours = new Map(
    vacationByEmployee.map((v) => [v.employeeNumber, v.monthlyUsageHours])
  );

  const dataRoot = await getDataRoot();
  const exportDir = path.join(dataRoot, "ייצוא");
  await fs.mkdir(exportDir, { recursive: true });

  const fileName = cognosExportFileName(month, year);
  const outPath = path.join(exportDir, fileName);
  const password = formatPeriodPassword(month, year);
  const encrypt = options.encrypt ?? true;

  const workbook = await XlsxPopulate.fromFileAsync(templatePath);
  const sheet = workbook.sheet(0);

  let clearRow = 2;
  while (clearRow <= 5000) {
    const val = sheet.cell(clearRow, CognosCol.LOCAL_PERSONAL_ID).value();
    if (!val && clearRow > 2) break;
    for (let col = 1; col <= COGNOS_COLUMN_COUNT; col++) {
      sheet.cell(clearRow, col).value(undefined);
    }
    clearRow++;
    if (clearRow > 500) break;
  }

  let row = 2;
  let recordCount = 0;

  for (const sal of salaryRows) {
    const master = byNumber.get(sal.employeeNumber);
    if (!master) continue;

    const globalId = cognosGlobalId(master);
    if (!globalId) continue;

    fillCognosDataRow(
      sheet,
      row,
      month,
      year,
      {
        employeeNumber: master.employeeNumber,
        lastName: master.lastName || sal.lastName,
        firstName: master.firstName || sal.firstName,
        idNumber: master.idNumber,
        jobCode: master.jobCode,
        department: master.department,
        globalBudgetCode: master.globalBudgetCode,
        employmentStatus: master.employmentStatus,
        startDate: master.startDate,
        endDate: master.endDate,
      },
      { employeeNumber: sal.employeeNumber, amount: sal.amount },
      { paidHolidayHours: vacationHours.get(sal.employeeNumber) }
    );

    row++;
    recordCount++;
  }

  const outputOptions = encrypt ? { password } : undefined;
  const buffer = await workbook.outputAsync(outputOptions);
  await fs.writeFile(outPath, buffer);

  let personalCopyPath: string | undefined;
  const personalRoot = options.userId
    ? await getUserPersonalExportPath(options.userId)
    : null;

  if (personalRoot) {
    await fs.mkdir(personalRoot, { recursive: true });
    personalCopyPath = path.join(personalRoot, fileName);
    await fs.writeFile(personalCopyPath, buffer);
  }

  return {
    path: outPath,
    exportDir,
    password: encrypt ? password : "",
    recordCount,
    personalCopyPath,
  };
}

// Re-export for scripts
export { COGNOS_TEMPLATE_HEADERS } from "@/lib/export/cognos-template";
