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
import { parseCognosInputRows } from "@/lib/import/cognos-input";
import {
  COGNOS_COLUMN_COUNT,
  CognosCol,
  writeCognosExportRow,
} from "@/lib/export/cognos-template";

export interface CognosMissingEmployee {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  reason: "not_in_master" | "missing_in_cognos_file";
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

export async function validateCognosExport(
  month: number,
  year: number
): Promise<CognosExportValidation | { error: string }> {
  const cognosSource = await prisma.cognosSourceFile.findUnique({
    where: { year_month: { year, month } },
  });

  if (!cognosSource?.filePath) {
    return { error: `לא נקלט קובץ COGNOS לחודש ${month}/${year}` };
  }

  try {
    await fs.access(cognosSource.filePath);
  } catch {
    return { error: "קובץ COGNOS קלט לא נמצא בנתיב השמור" };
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

  const cognosRows = await parseCognosInputRows(cognosSource.filePath);
  const employees = await prisma.employee.findMany();
  const byNumber = new Map(employees.map((e) => [e.employeeNumber, e]));
  const cognosIds = new Set(
    cognosRows.map((r) => r.localPersonalId).filter(Boolean)
  );

  const missingEmployees: CognosMissingEmployee[] = [];
  let exportableCount = 0;

  for (const row of cognosRows) {
    if (!row.localPersonalId) continue;

    const master = byNumber.get(row.localPersonalId);
    if (!master) {
      missingEmployees.push({
        employeeNumber: row.localPersonalId,
        firstName: row.name,
        lastName: row.surname,
        reason: "not_in_master",
      });
      continue;
    }

    exportableCount++;
  }

  for (const emp of employees) {
    if (!emp.endDate && !cognosIds.has(emp.employeeNumber)) {
      missingEmployees.push({
        employeeNumber: emp.employeeNumber,
        firstName: emp.firstName,
        lastName: emp.lastName,
        reason: "missing_in_cognos_file",
      });
    }
  }

  const blocking = missingEmployees.filter((m) => m.reason === "not_in_master");

  return {
    ok: blocking.length === 0 && hasTemplate && cognosRows.length > 0,
    recordCount: cognosRows.length,
    exportableCount,
    missingEmployees,
    hasCognosInput: true,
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
    (m) => m.reason === "not_in_master"
  );

  if (blocking.length > 0 && !options.force) {
    return {
      error:
        "נמצאו עובדים בקובץ COGNOS שלא במאגר. תקן או אשר «הפק בכל זאת».",
      validation,
    };
  }

  const cognosSource = await prisma.cognosSourceFile.findUnique({
    where: { year_month: { year, month } },
  });
  if (!cognosSource?.filePath) {
    return { error: "לא נמצא קובץ COGNOS קלט" };
  }

  const paths = await getDataPaths();
  const templatePath = path.join(paths.templates, COGNOS_TEMPLATE_NAME);
  const cognosRows = await parseCognosInputRows(cognosSource.filePath);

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

  for (const inputRow of cognosRows) {
    if (!inputRow.localPersonalId) continue;

    writeCognosExportRow(sheet, row, inputRow.values);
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

export { COGNOS_TEMPLATE_HEADERS } from "@/lib/export/cognos-template";
