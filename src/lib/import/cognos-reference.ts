import XlsxPopulate from "xlsx-populate";
import { cellString } from "@/lib/paths";

/** קודים גלובליים מקובץ COGNOS קלט — לבדיקת עובדים חסרים */
export async function parseCognosReferenceIds(filePath: string): Promise<Set<string>> {
  const workbook = await XlsxPopulate.fromFileAsync(filePath);
  const sheet = workbook.sheet(0);
  const ids = new Set<string>();

  let row = 2;
  while (row <= 5000) {
    const id = cellString(sheet.cell(row, 1).value());
    if (!id) {
      if (row > 2) break;
      row++;
      continue;
    }
    ids.add(id);
    row++;
  }

  return ids;
}
