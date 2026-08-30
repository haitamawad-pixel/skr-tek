"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Users, FileSpreadsheet, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DashboardData {
  employeeCount: number;
  pendingOnboarding: number;
  cognosIssues: number;
  vacationPeriods: Array<{ year: number; month: number; _count: { _all: number } }>;
  recentImports: Array<{
    id: string;
    fileName: string;
    fileType: string;
    status: string;
    message: string | null;
    createdAt: string;
  }>;
  lastScanAt: string | null;
  dataRoot: string;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/dashboard", { credentials: "same-origin" });
    if (res.status === 401) {
      window.location.href = "/login";
      return;
    }
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function scanNow() {
    setScanning(true);
    setScanResult(null);
    const res = await fetch("/api/scan", { method: "POST" });
    const result = await res.json();
    setScanning(false);
    if (res.ok) {
      const parts = Object.entries(result.imported ?? {})
        .filter(([, n]) => (n as number) > 0)
        .map(([k, n]) => `${k}: ${n}`)
        .join(", ");
      setScanResult(
        parts ? `סריקה הושלמה: ${parts}` : "סריקה הושלמה — לא נמצאו קבצים חדשים"
      );
      if (result.errors?.length) {
        setScanResult((prev) => `${prev}. שגיאות: ${result.errors.length}`);
      }
      load();
    } else {
      setScanResult(result.error ?? "שגיאה בסריקה");
    }
  }

  if (!data) {
    return <p className="text-muted-foreground text-center py-12">טוען...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">דשבורד</h1>
          <p className="text-muted-foreground text-sm">סקירה כללית — שכר-טק</p>
        </div>
        <Button onClick={scanNow} disabled={scanning} className="gap-2">
          <RefreshCw className={`size-4 ${scanning ? "animate-spin" : ""}`} />
          סרוק עכשיו
        </Button>
      </div>

      {scanResult && (
        <p className="rounded-lg bg-muted px-4 py-2 text-sm">{scanResult}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Users className="size-4" /> עובדים במאגר
            </CardDescription>
            <CardTitle className="text-3xl">{data.employeeCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <ClipboardList className="size-4" /> ממתינים לשאלון
            </CardDescription>
            <CardTitle className="text-3xl">{data.pendingOnboarding}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <FileSpreadsheet className="size-4" /> תקופות חופשות
            </CardDescription>
            <CardTitle className="text-3xl">{data.vacationPeriods.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>בעיות COGNOS (תקופה אחרונה)</CardDescription>
            <CardTitle
              className={`text-3xl ${data.cognosIssues > 0 ? "text-amber-600" : ""}`}
            >
              {data.cognosIssues}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">חודשים עם נתוני חופשות</CardTitle>
          </CardHeader>
          <CardContent>
            {data.vacationPeriods.length === 0 ? (
              <p className="text-muted-foreground text-sm">אין נתונים עדיין</p>
            ) : (
              <ul className="space-y-2">
                {data.vacationPeriods.map((p) => (
                  <li
                    key={`${p.year}-${p.month}`}
                    className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                  >
                    <span>
                      {String(p.month).padStart(2, "0")}/{p.year}
                    </span>
                    <Badge variant="secondary">{p._count._all} רשומות</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">קליטות אחרונות</CardTitle>
            <CardDescription>
              סריקה אחרונה:{" "}
              {data.lastScanAt
                ? new Date(data.lastScanAt).toLocaleString("he-IL")
                : "טרם בוצעה"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {data.recentImports.map((run) => (
                <li
                  key={run.id}
                  className="rounded-lg border px-3 py-2 text-sm space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{run.fileName}</span>
                    <Badge
                      variant={
                        run.status === "SUCCESS" ? "secondary" : "destructive"
                      }
                    >
                      {run.status}
                    </Badge>
                  </div>
                  {run.message && (
                    <p className="text-muted-foreground text-xs">{run.message}</p>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <p className="text-muted-foreground text-xs">
        נתיב נתונים: {data.dataRoot}
      </p>
    </div>
  );
}
