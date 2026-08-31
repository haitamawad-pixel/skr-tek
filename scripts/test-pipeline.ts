import { runEmployeeSync, runReportImport } from "../src/lib/import/scanner";
import { exportVacationReportsByManager } from "../src/lib/export/vacation-managers";
import { exportCognosReport, validateCognosExport } from "../src/lib/export/cognos";

async function main() {
  const employeeSync = await runEmployeeSync();
  console.log("employee sync:", employeeSync);

  const reportImport = await runReportImport();
  console.log("report import:", reportImport);

  const validation = await validateCognosExport(1, 2026);
  console.log("cognos validation:", JSON.stringify(validation, null, 2));

  const cognos = await exportCognosReport(1, 2026, { encrypt: true, force: true });
  console.log("cognos export:", JSON.stringify(cognos, null, 2));

  const exp = await exportVacationReportsByManager(1, 2026, { encrypt: true });
  console.log("vacation export:", JSON.stringify(exp, null, 2));
}

main();
