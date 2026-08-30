import path from "path";
import { prisma } from "./db";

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
    inputPayroll: path.join(root, "קלט", "ייצוא-שכד"),
    inputVacation: path.join(root, "קלט", "חופשות"),
    inputCorrespondence: path.join(root, "קלט", "תכתובות"),
    templates: path.join(root, "תבניות"),
    export: path.join(root, "ייצוא"),
    archive: path.join(root, "ארכיון"),
  };
}

export function vacationExportDir(year: number, month: number) {
  const mm = String(month).padStart(2, "0");
  return path.join("ייצוא", "חופשות", `${year}-${mm}`);
}

export function formatPeriodPassword(month: number, year: number): string {
  return `${String(month).padStart(2, "0")}${year}`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || "ללא_שם";
}

export function parseVacationFileName(fileName: string): { month: number; year: number } | null {
  const match = fileName.match(/דוח ניצול חופשות\s+(\d{2})(\d{4})/);
  if (!match) return null;
  const month = parseInt(match[1], 10);
  const year = parseInt(match[2], 10);
  if (month < 1 || month > 12) return null;
  return { month, year };
}

export function cellNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : parseFloat(String(value).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function cellString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}
