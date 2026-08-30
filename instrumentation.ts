export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startDailyScanner } = await import("@/lib/scheduler");
    startDailyScanner();
  }
}
