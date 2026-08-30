import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";
import { getDataPaths, parseVacationFileName } from "@/lib/paths";
import { importVacationFile } from "./vacation";
import { importEmployeeFile } from "./employees";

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
  await fs.mkdir(paths.inputPayroll, { recursive: true });
  await fs.mkdir(paths.inputVacation, { recursive: true });
  await fs.mkdir(paths.inputCorrespondence, { recursive: true });
  await fs.mkdir(paths.templates, { recursive: true });
  await fs.mkdir(paths.export, { recursive: true });
  await fs.mkdir(paths.archive, { recursive: true });
}

export async function runScan(): Promise<{
  vacation: number;
  employees: number;
  errors: string[];
}> {
  await ensureDataDirs();
  const paths = await getDataPaths();
  const errors: string[] = [];
  let vacation = 0;
  let employees = 0;

  const vacationFiles = await listXlsxFiles(paths.inputVacation);
  for (const filePath of vacationFiles) {
    const fileName = path.basename(filePath);
    if (!parseVacationFileName(fileName)) continue;
    const result = await importVacationFile(filePath, fileName);
    if (result.ok) vacation++;
    else if (result.error) errors.push(`${fileName}: ${result.error}`);
  }

  const payrollFiles = await listXlsxFiles(paths.inputPayroll);
  for (const filePath of payrollFiles) {
    const fileName = path.basename(filePath);
    if (parseVacationFileName(fileName)) continue;
    const result = await importEmployeeFile(filePath, fileName);
    if (result.ok) employees++;
    else if (result.error) errors.push(`${fileName}: ${result.error}`);
  }

  await prisma.appSettings.update({
    where: { id: "default" },
    data: { lastScanAt: new Date() },
  });

  return { vacation, employees, errors };
}
