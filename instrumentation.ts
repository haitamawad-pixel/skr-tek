export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startDailyScanner, startEmployeeFolderWatcher } = await import(
      "@/lib/scheduler"
    );
    startDailyScanner();
    await startEmployeeFolderWatcher();
  }
}
