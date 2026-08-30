"use client";

import { useEffect, useState } from "react";
import { FileSpreadsheet, Download, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Period {
  year: number;
  month: number;
  _count: { _all: number };
}

interface ExportFile {
  manager: string;
  path: string;
  employeeCount: number;
}

interface Validation {
  ok: boolean;
  employeesWithoutManager: Array<{
    employeeNumber: string;
    firstName: string;
    lastName: string;
  }>;
  managerCount: number;
  recordCount: number;
}

export default function VacationReportPage() {
  const [month, setMonth] = useState("01");
  const [year, setYear] = useState("2026");
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [encrypt, setEncrypt] = useState(true);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [showForcePrompt, setShowForcePrompt] = useState(false);
  const [result, setResult] = useState<{
    files: ExportFile[];
    personalCopies: Array<{ manager: string; path: string }>;
    exportDir: string;
    password: string;
    skippedManagers: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setPeriods(d.vacationPeriods ?? []));
  }, []);

  const selectedPeriod = periods.find(
    (p) => p.month === parseInt(month, 10) && p.year === parseInt(year, 10)
  );

  async function checkValidation() {
    const res = await fetch(
      `/api/reports/vacation?month=${month}&year=${year}`
    );
    if (res.ok) {
      setValidation(await res.json());
    }
  }

  useEffect(() => {
    checkValidation();
  }, [month, year]);

  async function generate(force = false) {
    setLoading(true);
    setError("");
    setResult(null);
    setShowForcePrompt(false);

    const res = await fetch("/api/reports/vacation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        month: parseInt(month, 10),
        year: parseInt(year, 10),
        force,
        encrypt,
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      if (data.validation && !data.validation.ok) {
        setValidation(data.validation);
        setShowForcePrompt(true);
        setError(data.error ?? "נמצאו עובדים ללא מנהל");
        return;
      }
      setError(data.error ?? "שגיאה בהפקה");
      return;
    }

    setResult(data);
    checkValidation();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">דוח חופשות למנהל</h1>
        <p className="text-muted-foreground text-sm">
          ייצוא ל־M:\דוחות\דוח ניצול חופשה\[שנה]\
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            בחירת תקופה
          </CardTitle>
          <CardDescription>הזן החודש שעבורו תרצה להפיק הדוחות</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <Label htmlFor="month">חודש</Label>
              <Input
                id="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-24"
                maxLength={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="year">שנה</Label>
              <Input
                id="year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-28"
                maxLength={4}
              />
            </div>
          </div>

          {selectedPeriod ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-400">
              ✓ נקלטו {selectedPeriod._count._all} רשומות לתקופה זו
            </p>
          ) : (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              אין נתונים נקלטים לחודש זה
            </p>
          )}

          {validation && !validation.ok && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm space-y-2">
              <p className="flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4" />
                {validation.employeesWithoutManager.length} עובדים ללא מנהל
              </p>
              <ul className="text-xs space-y-1">
                {validation.employeesWithoutManager.slice(0, 5).map((e) => (
                  <li key={e.employeeNumber}>
                    {e.firstName} {e.lastName} ({e.employeeNumber})
                  </li>
                ))}
                {validation.employeesWithoutManager.length > 5 && (
                  <li>… ועוד</li>
                )}
              </ul>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Checkbox
              id="encrypt"
              checked={encrypt}
              onCheckedChange={(v) => setEncrypt(Boolean(v))}
            />
            <Label htmlFor="encrypt" className="text-sm">
              הצפן קבצים (סיסמה MMYYYY)
            </Label>
          </div>

          {error && <p className="text-destructive text-sm">{error}</p>}

          {showForcePrompt && (
            <div className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => generate(true)}>
                הפק בכל זאת (דוחות שגויים)
              </Button>
              <Button variant="outline" onClick={() => setShowForcePrompt(false)}>
                ביטול
              </Button>
            </div>
          )}

          {!showForcePrompt && (
            <Button onClick={() => generate(false)} disabled={loading} className="gap-2">
              <Download className="size-4" />
              {loading ? "מפיק..." : "הפק דוחות"}
            </Button>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">דוחות שהופקו</CardTitle>
            <CardDescription>
              תיקייה: <code dir="ltr" className="text-xs">{result.exportDir}</code>
              {result.password && (
                <>
                  <br />
                  סיסמה: <Badge variant="outline" dir="ltr">{result.password}</Badge>
                </>
              )}
              {result.personalCopies.length > 0 && (
                <>
                  <br />
                  העתק אישי: {result.personalCopies.length} קבצים
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.files.map((f) => (
                <li
                  key={f.manager}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span className="truncate">{f.manager}</span>
                  <span className="text-muted-foreground text-xs">
                    {f.employeeCount} עובדים
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
