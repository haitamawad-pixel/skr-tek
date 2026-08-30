import path from "path";
import { prisma } from "./db";
import { formatPeriodPassword } from "./file-patterns";

export async function getDataRoot(): Promise<string> {
  const settings = await prisma.appSettings.findUnique({
    where: { id: "default" },
  });
  return settings?.dataRoot ?? process.env.DATA_ROOT ?? "./data";
}

export async function getDataPaths() {
  const root = await getDataRoot();
  return {
    root,
    input: path.join(root, "קלט"),
    templates: path.join(root, "תבניות"),
    vacationExportRoot: path.join(root, "דוח ניצול חופשה"),
    export: path.join(root, "ייצוא"),
    archive: path.join(root, "ארכיון"),
  };
}

/** M:\דוחות\דוח ניצול חופשה\2026\ */
export function vacationManagerExportDir(year: number): string {
  return path.join("דוח ניצול חופשה", String(year));
}

export function vacationManagerExportFileName(
  manager: string,
  month: number,
  year: number
): string {
  const mmYYYY = formatPeriodPassword(month, year);
  const safe = sanitizeFileName(manager);
  return `דוח ניצול חופשות ${mmYYYY} - ${safe}.xlsx`;
}

export const COGNOS_TEMPLATE_NAME = "תבנית COGNOS.xlsx";

export function cognosExportFileName(month: number, year: number): string {
  const mmYYYY = formatPeriodPassword(month, year);
  return `COGNOS ${mmYYYY}.xlsx`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || "ללא_שם";
}

export function cellNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n =
    typeof value === "number" ? value : parseFloat(String(value).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function cellString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export async function getUserPersonalExportPath(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { personalExportPath: true },
  });
  return user?.personalExportPath ?? null;
}
