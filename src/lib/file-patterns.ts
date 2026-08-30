/**
 * שמות קבצי קלט קבועים + MMYYYY (6 ספרות)
 */
export type InputFileKind =
  | "employees"
  | "vacation"
  | "salary_cost"
  | "cognos";

export interface ParsedInputFile {
  kind: InputFileKind;
  month: number;
  year: number;
  mmYYYY: string;
}

const MMYYYY = "(\\d{2})(\\d{4})";

const PATTERNS: Array<{ kind: InputFileKind; regex: RegExp }> = [
  { kind: "employees", regex: new RegExp(`^עובדים\\s*${MMYYYY}`, "i") },
  {
    kind: "vacation",
    regex: new RegExp(`^(?:דוח חופשות|דוח ניצול חופשות)\\s*${MMYYYY}`, "i"),
  },
  {
    kind: "salary_cost",
    regex: new RegExp(`^דוח עלות שכר\\s*${MMYYYY}`, "i"),
  },
  { kind: "cognos", regex: new RegExp(`^COGNOS\\s*${MMYYYY}`, "i") },
];

export function parseInputFileName(fileName: string): ParsedInputFile | null {
  const base = fileName.replace(/\.(xlsx|xls)$/i, "").trim();
  for (const { kind, regex } of PATTERNS) {
    const match = base.match(regex);
    if (!match) continue;
    const month = parseInt(match[1], 10);
    const year = parseInt(match[2], 10);
    if (month < 1 || month > 12) return null;
    return {
      kind,
      month,
      year,
      mmYYYY: `${match[1]}${match[2]}`,
    };
  }
  return null;
}

export const INPUT_FILE_LABELS: Record<InputFileKind, string> = {
  employees: "עובדים MMYYYY",
  vacation: "דוח חופשות MMYYYY",
  salary_cost: "דוח עלות שכר MMYYYY",
  cognos: "COGNOS MMYYYY",
};

export function formatPeriodPassword(month: number, year: number): string {
  return `${String(month).padStart(2, "0")}${year}`;
}
