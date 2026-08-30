"use client";

import { useEffect, useState } from "react";
import { FileSpreadsheet, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function VacationReportPage() {
  const [month, setMonth] = useState("01");
  const [year, setYear] = useState("2026");
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    files: ExportFile[];
    exportDir: string;
    password: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setPeriods(d.vacationPeriods ?? []));
  }, []);

  const selectedPeriod = periods.find(
    (p) => p.month === parseInt(month, 10) && p.year === parseInt(year, 10)
  );

  async function generate() {
    setLoading(true);
    setError("");
    setResult(null);

    const res = await fetch("/api/reports/vacation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month: parseInt(month, 10), year: parseInt(year, 10) }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "שגיאה בהפקה");
      return;
    }

    setResult(data);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">דוח חופשות למנהל</h1>
        <p className="text-muted-foreground text-sm">
          הפקת דוח נפרד לכל מנהל — עם עיצוב מהקובץ המקורי והצפנה
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            בחירת תקופה
          </CardTitle>
          <CardDescription>
            הזן החודש שעבורו תרצה להפיק הדוחות (חובה)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <Label htmlFor="month">חודש</Label>
              <Input
                id="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="01"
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
                placeholder="2026"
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

          {error && <p className="text-destructive text-sm">{error}</p>}

          <Button onClick={generate} disabled={loading} className="gap-2">
            <Download className="size-4" />
            {loading ? "מפיק..." : "הפק דוחות"}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">דוחות שהופקו</CardTitle>
            <CardDescription>
              תיקייה: <code dir="ltr" className="text-xs">{result.exportDir}</code>
              <br />
              סיסמה לכל קובץ: <Badge variant="outline" dir="ltr">{result.password}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.files.map((f) => (
                <li
                  key={f.manager}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span>{f.manager}</span>
                  <span className="text-muted-foreground text-xs">
                    {f.employeeCount} עובדים
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {periods.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">חודשים זמינים במאגר</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {periods.map((p) => (
              <Button
                key={`${p.year}-${p.month}`}
                variant="outline"
                size="sm"
                onClick={() => {
                  setMonth(String(p.month).padStart(2, "0"));
                  setYear(String(p.year));
                }}
              >
                {String(p.month).padStart(2, "0")}/{p.year}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
