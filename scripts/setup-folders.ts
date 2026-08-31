/**
 * יצירת מבנה תיקיות לנתיב מערכת (ברירת מחדל ./data או DATA_ROOT)
 */
import fs from "fs/promises";
import path from "path";

async function main() {
  const root = process.env.DATA_ROOT ?? path.join(process.cwd(), "data");
  const dirs = [
    path.join(root, "קלט"),
    path.join(root, "תבניות"),
    path.join(root, "ייצוא"),
    path.join(root, "ארכיון"),
    path.join(root, "דוח ניצול חופשה"),
  ];

  for (const dir of dirs) {
    await fs.mkdir(dir, { recursive: true });
    console.log("✓", dir);
  }

  console.log("\nמוכן. שים קבצים ב:", path.join(root, "קלט"));
  console.log("תבנית COGNOS:", path.join(root, "תבניות", "תבנית COGNOS.xlsx"));
}

main();
