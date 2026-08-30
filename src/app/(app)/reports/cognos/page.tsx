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

interface SalaryPeriod {
  year: number;
  month: number;
  recordCount: number;
}

interface MissingEmployee {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  reason: "not_in_master" | "missing_global_id" | "missing_from_cognos_input";
}

interface Validation {
  ok: boolean;
  recordCount: number;
  exportableCount: number;
  missingEmployees: MissingEmployee[];
  hasCognosInput: boolean;
  hasTemplate: boolean;
}

const reasonLabels: Record<MissingEmployee["reason"], string> = {
  not_in_master: "לא במאגר עובדים",
  missing_global_id: "ללא מזהה גלובלי",
  missing_from_cognos_input: "חסר בקובץ COGNOS קלט",
};

export default function CognosReportPage() {
  const [month, setMonth] = useState("01");
  const [year, setYear] = useState("2026");
  const [periods, setPeriods] = useState<SalaryPeriod[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [encrypt, setEncrypt] = useState(true);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [showForcePrompt, setShowForcePrompt] = useState(false);
  const [result, setResult] = useState<{
    path: string;
    exportDir: string;
    password: string;
    recordCount: number;
    personalCopyPath?: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setPeriods(d.salaryCostPeriods ?? []));
  }, []);

  const selectedPeriod = periods.find(
    (p) => p.month === parseInt(month, 10) && p.year === parseInt(year, 10)
  );

  async function checkValidation() {
    const res = await fetch(`/api/reports/cognos?month=${month}&year=${year}`);
    if (res.ok) {
      setValidation(await res.json());
    } else {
      setValidation(null);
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

    const res = await fetch("/api/reports/cognos", {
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
      if (data.validation) {
        setValidation(data.validation);
        setShowForcePrompt(true);
        setError(data.error ?? "בדיקות נכשלו");
        return;
      }
      setError(data.error ?? "שגיאה בהפקה");
      return;
    }

    setResult(data);
    checkValidation();
  }

  const blockingMissing =
    validation?.missingEmployees.filter(
      (m) => m.reason === "not_in_master" || m.reason === "missing_global_id"
    ) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">ייצוא COGNOS</h1>
        <p className="text-muted-foreground text-sm">
          מיפוי עמודות A–AV לתבנית Cognos (RECORD TYPE, YEAR, MONTH… COST ELEMENT 10)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            בחירת תקופה
          </CardTitle>
          <CardDescription>
            נדרש: דוח עלות שכר MMYYYY, מאגר עובדים, תבנית בתיקייה תבניות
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
              ✓ נקלטו {selectedPeriod.recordCount} עובדים בדוח עלות שכר
            </p>
          ) : (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              אין דוח עלות שכר נקלט לחודש זה
            </p>
          )}

          {validation && !validation.hasTemplate && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              ⚠ חסרה תבנית «תבנית COGNOS.xlsx» בתיקייה תבניות
            </p>
          )}

          {validation && validation.missingEmployees.length > 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm space-y-2">
              <p className="flex items-center gap-2 font-medium">
                <AlertTriangle className="size-4" />
                {validation.missingEmployees.length} בעיות זוהו
                {blockingMissing.length > 0 && ` (${blockingMissing.length} חוסמות)`}
              </p>
              <ul className="text-xs space-y-1">
                {validation.missingEmployees.slice(0, 8).map((e) => (
                  <li key={`${e.employeeNumber}-${e.reason}`}>
                    {e.firstName} {e.lastName} ({e.employeeNumber}) —{" "}
                    {reasonLabels[e.reason]}
                  </li>
                ))}
                {validation.missingEmployees.length > 8 && <li>… ועוד</li>}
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
              הצפן קובץ (סיסמה MMYYYY)
            </Label>
          </div>

          {error && <p className="text-destructive text-sm">{error}</p>}

          {showForcePrompt && (
            <div className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => generate(true)}>
                הפק בכל זאת
              </Button>
              <Button variant="outline" onClick={() => setShowForcePrompt(false)}>
                ביטול
              </Button>
            </div>
          )}

          {!showForcePrompt && (
            <Button onClick={() => generate(false)} disabled={loading} className="gap-2">
              <Download className="size-4" />
              {loading ? "מפיק..." : "הפק COGNOS"}
            </Button>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">קובץ הופק</CardTitle>
            <CardDescription>
              תיקייה: <code dir="ltr" className="text-xs">{result.exportDir}</code>
              <br />
              קובץ: <code dir="ltr" className="text-xs">{result.path}</code>
              {result.password && (
                <>
                  <br />
                  סיסמה: <Badge variant="outline" dir="ltr">{result.password}</Badge>
                </>
              )}
              <br />
              {result.recordCount} שורות
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
