import { prisma } from "./db";
import { runScan } from "./import/scanner";

let started = false;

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

      await runScan();
    } catch (err) {
      console.error("[שכר-טק] סריקה יומית נכשלה:", err);
    }
  }, 60 * 60 * 1000);
}
