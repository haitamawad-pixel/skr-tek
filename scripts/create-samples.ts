import XlsxPopulate from "xlsx-populate";
import path from "path";
import fs from "fs/promises";
import { COGNOS_TEMPLATE_HEADERS, COGNOS_COMPANY_CODE, CognosCol } from "../src/lib/export/cognos-template";

async function main() {
  const root = path.join(process.cwd(), "data");
  const inputDir = path.join(root, "קלט");
  const templatesDir = path.join(root, "תבניות");
  const vacationExport = path.join(root, "דוח ניצול חופשה", "2026");

  await fs.mkdir(inputDir, { recursive: true });
  await fs.mkdir(templatesDir, { recursive: true });
  await fs.mkdir(vacationExport, { recursive: true });

  const vacationPath = path.join(inputDir, "דוח חופשות 012026.xlsx");
  const wb = await XlsxPopulate.fromBlankAsync();
  const sheet = wb.sheet(0);

  const headers = [
    "סיכומים",
    "מנהל",
    "מספר עובד",
    "שם משפחה",
    "שם פרטי",
    "מחלקה",
    "מכסת חופש שנתית",
    "יתרת חופשה",
    "יתרת מחלה",
    "01 - זיכוי חודשי חופשה (אוטו') יחידות",
    "01 - ניצול חופש החודש",
    "תעריף שעה",
    "יתרת חופשה לסוף חודש בימים",
  ];

  headers.forEach((h, i) => sheet.cell(1, i + 1).value(h));

  const rows = [
    ["", "דנה כהן", "101", "לוי", "יוסי", "תפעול", 22, 5, 0, 18.4, 8, 55, 4.2],
    ["", "דנה כהן", "102", "ישראלי", "מירי", "תפעול", 22, 3, 0, 18.4, 0, 48, 2.8],
    ["", "אבי לב", "201", "גולן", "עמית", "מכירות", 24, 8, 0, 20, 16, 62, 6.5],
    ["", "אבי לב", "202", "ברק", "נועה", "מכירות", 24, 6, 0, 20, 4, 58, 5.1],
  ];

  rows.forEach((row, ri) => {
    row.forEach((val, ci) => sheet.cell(ri + 2, ci + 1).value(val));
  });

  await wb.toFileAsync(vacationPath);

  const empPath = path.join(inputDir, "עובדים 012026.xlsx");
  const empWb = await XlsxPopulate.fromBlankAsync();
  const empSheet = empWb.sheet(0);

  const empHeaders = [
    "מספר עובד",
    "מספר הנה",
    "שם משפחה",
    "שם פרטי",
    "הערה 2",
    "מחלקה",
    "קוד תפקיד",
    "מעמד",
    "מצב",
    "תחילת עבודה",
    "הפסקת עבודה",
    "סיבת הפסקת עבודה",
    "תעודת זהות",
  ];

  empHeaders.forEach((h, i) => empSheet.cell(1, i + 1).value(h));

  const empRows = [
    ["101", "HN101", "לוי", "יוסי", "GL-4501", "תפעול", "10", "קבוע", "פעיל", "01/01/2024", "", "", "123456782"],
    ["102", "HN102", "ישראלי", "מירי", "GL-4502", "תפעול", "11", "קבוע", "פעיל", "15/06/2025", "", "", "234567891"],
    ["201", "HN201", "גולן", "עמית", "GL-3100", "מכירות", "20", "קבוע", "פעיל", "03/03/2023", "", "", "345678902"],
    ["202", "HN202", "ברק", "נועה", "GL-3101", "מכירות", "21", "קבוע", "פעיל", "01/12/2025", "", "", "456789013"],
  ];

  empRows.forEach((row, ri) => {
    row.forEach((val, ci) => empSheet.cell(ri + 2, ci + 1).value(val));
  });

  await empWb.toFileAsync(empPath);

  const salaryPath = path.join(inputDir, "דוח עלות שכר 012026.xlsx");
  const salWb = await XlsxPopulate.fromBlankAsync();
  const salSheet = salWb.sheet(0);
  ["מספר עובד", "שם משפחה", "שם פרטי", "עלות שכר"].forEach((h, i) =>
    salSheet.cell(1, i + 1).value(h)
  );
  const salRows = [
    ["101", "לוי", "יוסי", 12500],
    ["102", "ישראלי", "מירי", 11800],
    ["201", "גולן", "עמית", 14200],
    ["202", "ברק", "נועה", 9800],
  ];
  salRows.forEach((row, ri) => {
    row.forEach((val, ci) => salSheet.cell(ri + 2, ci + 1).value(val));
  });
  await salWb.toFileAsync(salaryPath);

  const cognosPath = path.join(inputDir, "COGNOS 012026.xlsx");
  const cogWb = await XlsxPopulate.fromBlankAsync();
  const cogSheet = cogWb.sheet(0);
  COGNOS_TEMPLATE_HEADERS.forEach((h, i) => cogSheet.cell(1, i + 1).value(h));

  const cognosSampleRows = [
    { id: "101", surname: "לוי", name: "יוסי", centre: "GL-4501", wages: 12500 },
    { id: "102", surname: "ישראלי", name: "מירי", centre: "GL-4502", wages: 11800 },
    { id: "201", surname: "גולן", name: "עמית", centre: "GL-3100", wages: 14200 },
    { id: "202", surname: "ברק", name: "נועה", centre: "GL-3101", wages: 9800 },
  ];

  cognosSampleRows.forEach((r, i) => {
    const row = i + 2;
    cogSheet.cell(row, CognosCol.RECORD_TYPE).value("ACT");
    cogSheet.cell(row, CognosCol.YEAR).value(2026);
    cogSheet.cell(row, CognosCol.MONTH).value(1);
    cogSheet.cell(row, CognosCol.VERSION).value("ACT");
    cogSheet.cell(row, CognosCol.COMPANY).value(COGNOS_COMPANY_CODE);
    cogSheet.cell(row, CognosCol.LOCAL_PERSONAL_ID).value(r.id);
    cogSheet.cell(row, CognosCol.SURNAME).value(r.surname);
    cogSheet.cell(row, CognosCol.NAME).value(r.name);
    cogSheet.cell(row, CognosCol.LOCAL_COST_CENTRE).value(r.centre);
    cogSheet.cell(row, CognosCol.CURRENCY).value("ILS");
    cogSheet.cell(row, CognosCol.WAGES_AND_SALARY).value(r.wages);
    cogSheet.cell(row, CognosCol.GROSS_MONTHLY_BASE).value(r.wages);
  });
  await cogWb.toFileAsync(cognosPath);

  const templatePath = path.join(templatesDir, "תבנית COGNOS.xlsx");
  const tplWb = await XlsxPopulate.fromBlankAsync();
  const tplSheet = tplWb.sheet(0);
  COGNOS_TEMPLATE_HEADERS.forEach((h, i) => tplSheet.cell(1, i + 1).value(h));
  await tplWb.toFileAsync(templatePath);

  console.log("Sample files created in:", inputDir);
  console.log("Template:", templatePath);
}

main();
