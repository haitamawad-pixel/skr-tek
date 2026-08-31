import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";
import { getDataPaths } from "@/lib/paths";
import { parseInputFileName, type InputFileKind } from "@/lib/file-patterns";
import { importVacationFile } from "./vacation";
import { importEmployeeFile } from "./employees";
import { importSalaryCostFile } from "./salary-cost";
import { importCognosFile } from "./cognos";

const REPORT_KINDS: InputFileKind[] = ["vacation", "salary_cost", "cognos"];

async function listXlsxFiles(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await listXlsxFiles(full)));
      } else if (
        entry.isFile() &&
        /\.(xlsx|xls)$/i.test(entry.name) &&
        !entry.name.startsWith(".")
      ) {
        files.push(full);
      }
    }
    return files;
  } catch {
    return [];
  }
}

export async function ensureDataDirs() {
  const paths = await getDataPaths();
  await fs.mkdir(paths.input, { recursive: true });
  await fs.mkdir(paths.templates, { recursive: true });
  await fs.mkdir(paths.vacationExportRoot, { recursive: true });
  await fs.mkdir(paths.export, { recursive: true });
  await fs.mkdir(paths.archive, { recursive: true });
}

function emptyImportCounts(): Record<InputFileKind, number> {
  return {
    employees: 0,
    vacation: 0,
    salary_cost: 0,
    cognos: 0,
  };
}

async function importFile(
  filePath: string,
  fileName: string,
  parsed: NonNullable<ReturnType<typeof parseInputFileName>>
): Promise<{ ok: boolean; error?: string }> {
  switch (parsed.kind) {
    case "employees":
      return await importEmployeeFile(filePath, fileName);
    case "vacation":
      return await importVacationFile(filePath, fileName, parsed);
    case "salary_cost":
      return await importSalaryCostFile(filePath, fileName, parsed);
    case "cognos":
      return await importCognosFile(filePath, fileName, parsed);
  }
}

async function scanKinds(
  kinds: InputFileKind[]
): Promise<{
  imported: Record<InputFileKind, number>;
  errors: string[];
}> {
  await ensureDataDirs();
  const paths = await getDataPaths();
  const errors: string[] = [];
  const imported = emptyImportCounts();
  const kindSet = new Set(kinds);

  const files = await listXlsxFiles(paths.input);

  for (const filePath of files) {
    const fileName = path.basename(filePath);
    const parsed = parseInputFileName(fileName);
    if (!parsed) {
      if (kindSet.size === REPORT_KINDS.length + 1) {
        errors.push(`${fileName}: שם לא תואם לקבצי קלט מוגדרים`);
      }
      continue;
    }

    if (!kindSet.has(parsed.kind)) continue;

    const result = await importFile(filePath, fileName, parsed);
    if (result.ok) imported[parsed.kind]++;
    else if (result.error) errors.push(`${fileName}: ${result.error}`);
  }

  return { imported, errors };
}

/** סנכרון אוטומטי — רק קובץ עובדים */
export async function runEmployeeSync(): Promise<{
  imported: Record<InputFileKind, number>;
  errors: string[];
}> {
  const result = await scanKinds(["employees"]);

  await prisma.appSettings.update({
    where: { id: "default" },
    data: { lastScanAt: new Date() },
  });

  return result;
}

/** קליטה יזומה — דוחות חודשיים (לא עובדים) */
export async function runReportImport(
  kinds: InputFileKind[] = REPORT_KINDS
): Promise<{
  imported: Record<InputFileKind, number>;
  errors: string[];
}> {
  const allowed = kinds.filter((k) => k !== "employees");
  if (allowed.length === 0) {
    return { imported: emptyImportCounts(), errors: [] };
  }
  return scanKinds(allowed);
}

/** @deprecated השתמש ב-runEmployeeSync או runReportImport */
export async function runScan() {
  return scanKinds(["employees", ...REPORT_KINDS]);
}
