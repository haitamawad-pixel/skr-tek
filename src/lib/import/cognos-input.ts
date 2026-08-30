import XlsxPopulate from "xlsx-populate";
import { cellString } from "@/lib/paths";
import {
  COGNOS_COLUMN_COUNT,
  CognosCol,
} from "@/lib/export/cognos-template";

export interface CognosInputRow {
  /** עמודות A–AV (אינדקס 0 = עמודה A) */
  values: unknown[];
  localPersonalId: string;
  surname: string;
  name: string;
}

export async function parseCognosInputRows(filePath: string): Promise<CognosInputRow[]> {
  const workbook = await XlsxPopulate.fromFileAsync(filePath);
  const sheet = workbook.sheet(0);
  const rows: CognosInputRow[] = [];

  let row = 2;
  while (row <= 5000) {
    const localPersonalId = cellString(
      sheet.cell(row, CognosCol.LOCAL_PERSONAL_ID).value()
    );
    const recordType = cellString(sheet.cell(row, CognosCol.RECORD_TYPE).value());

    if (!localPersonalId && !recordType) {
      if (row > 2) break;
      row++;
      continue;
    }

    const values: unknown[] = [];
    for (let col = 1; col <= COGNOS_COLUMN_COUNT; col++) {
      values.push(sheet.cell(row, col).value());
    }

    rows.push({
      values,
      localPersonalId,
      surname: cellString(sheet.cell(row, CognosCol.SURNAME).value()),
      name: cellString(sheet.cell(row, CognosCol.NAME).value()),
    });
    row++;
  }

  return rows;
}
