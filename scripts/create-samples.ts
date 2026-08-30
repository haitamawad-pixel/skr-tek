import XlsxPopulate from "xlsx-populate";
import path from "path";
import fs from "fs/promises";

async function main() {
  const root = path.join(process.cwd(), "data");
  const vacationDir = path.join(root, "קלט", "חופשות");
  const payrollDir = path.join(root, "קלט", "ייצוא-שכד");

  await fs.mkdir(vacationDir, { recursive: true });
  await fs.mkdir(payrollDir, { recursive: true });

  const vacationPath = path.join(vacationDir, "דוח ניצול חופשות 012026.xlsx");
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

  const empPath = path.join(payrollDir, "רשימת-עובדים.xlsx");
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

  console.log("Sample files created:");
  console.log(vacationPath);
  console.log(empPath);
}

main();
