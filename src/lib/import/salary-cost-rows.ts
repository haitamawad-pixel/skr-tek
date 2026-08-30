import XlsxPopulate from "xlsx-populate";
import { cellNumber, cellString } from "@/lib/paths";

export interface SalaryCostRow {
  employeeNumber: string;
  lastName: string;
  firstName: string;
  amount: number;
}

export async function parseSalaryCostRows(filePath: string): Promise<SalaryCostRow[]> {
  const workbook = await XlsxPopulate.fromFileAsync(filePath);
  const sheet = workbook.sheet(0);
  const rows: SalaryCostRow[] = [];

  let row = 2;
  while (row <= 5000) {
    const employeeNumber = cellString(sheet.cell(row, 1).value());
    if (!employeeNumber) {
      if (row > 2 && !cellString(sheet.cell(row, 2).value())) break;
      row++;
      continue;
    }

    const amount = cellNumber(sheet.cell(row, 4).value()) ?? 0;
    rows.push({
      employeeNumber,
      lastName: cellString(sheet.cell(row, 2).value()),
      firstName: cellString(sheet.cell(row, 3).value()),
      amount,
    });
    row++;
  }

  return rows;
}
