import fs from "fs";
import { prisma } from "./db";
import { getDataPaths } from "./paths";
import { parseInputFileName } from "./file-patterns";
import { runEmployeeSync } from "./import/scanner";

let started = false;
let watchStarted = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function startDailyScanner() {
  if (started) return;
  started = true;

  setInterval(async () => {
    try {
      const settings = await prisma.appSettings.findUnique({
        where: { id: "default" },
      });
      if (!settings) return;

      const now = new Date();
      if (now.getHours() !== settings.scanHour) return;

      const last = settings.lastScanAt;
      if (last && last.toDateString() === now.toDateString()) return;

      await runEmployeeSync();
    } catch (err) {
      console.error("[שכר-טק] סנכרון עובדים יומי נכשל:", err);
    }
  }, 60 * 60 * 1000);
}

export async function startEmployeeFolderWatcher() {
  if (watchStarted) return;
  watchStarted = true;

  try {
    const paths = await getDataPaths();
    await fs.promises.mkdir(paths.input, { recursive: true });

    // סנכרון ראשוני בהפעלת השרת
    await runEmployeeSync();

    fs.watch(paths.input, (_, filename) => {
      if (!filename) return;
      const parsed = parseInputFileName(filename);
      if (!parsed || parsed.kind !== "employees") return;

      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        runEmployeeSync().catch((err) => {
          console.error("[שכר-טק] סנכרון עובדים אוטומטי נכשל:", err);
        });
      }, 3000);
    });
  } catch (err) {
    console.error("[שכר-טק] לא ניתן להאזין לתיקיית קלט:", err);
  }
}
