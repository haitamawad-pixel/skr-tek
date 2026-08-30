import { runScan } from "../src/lib/import/scanner";
import { exportVacationReportsByManager } from "../src/lib/export/vacation-managers";

async function main() {
  const scan = await runScan();
  console.log("scan:", scan);
  const exp = await exportVacationReportsByManager(1, 2026, { encrypt: true });
  console.log("export:", JSON.stringify(exp, null, 2));
}

main();
