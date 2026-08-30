import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";
import { getDataPaths } from "@/lib/paths";
import { parseInputFileName, type InputFileKind } from "@/lib/file-patterns";
import { importVacationFile } from "./vacation";
import { importEmployeeFile } from "./employees";
import { importSalaryCostFile } from "./salary-cost";
import { importCognosFile } from "./cognos";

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

export async function runScan(): Promise<{
  imported: Record<InputFileKind, number>;
  errors: string[];
}> {
  await ensureDataDirs();
  const paths = await getDataPaths();
  const errors: string[] = [];
  const imported: Record<InputFileKind, number> = {
    employees: 0,
    vacation: 0,
    salary_cost: 0,
    cognos: 0,
  };

  const files = await listXlsxFiles(paths.input);

  for (const filePath of files) {
    const fileName = path.basename(filePath);
    const parsed = parseInputFileName(fileName);
    if (!parsed) {
      errors.push(`${fileName}: שם לא תואם לקבצי קלט מוגדרים`);
      continue;
    }

    let result: { ok: boolean; error?: string };
    switch (parsed.kind) {
      case "employees":
        result = await importEmployeeFile(filePath, fileName);
        if (result.ok) imported.employees++;
        else if (result.error) errors.push(`${fileName}: ${result.error}`);
        break;
      case "vacation":
        result = await importVacationFile(filePath, fileName, parsed);
        if (result.ok) imported.vacation++;
        else if (result.error) errors.push(`${fileName}: ${result.error}`);
        break;
      case "salary_cost":
        result = await importSalaryCostFile(filePath, fileName, parsed);
        if (result.ok) imported.salary_cost++;
        else if (result.error) errors.push(`${fileName}: ${result.error}`);
        break;
      case "cognos":
        result = await importCognosFile(filePath, fileName, parsed);
        if (result.ok) imported.cognos++;
        else if (result.error) errors.push(`${fileName}: ${result.error}`);
        break;
    }
  }

  await prisma.appSettings.update({
    where: { id: "default" },
    data: { lastScanAt: new Date() },
  });

  return { imported, errors };
}
