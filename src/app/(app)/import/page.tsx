"use client";

import { useEffect, useState } from "react";
import { FolderInput, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { INPUT_FILE_LABELS, type InputFileKind } from "@/lib/file-patterns";

interface ImportRun {
  id: string;
  fileName: string;
  fileType: string;
  status: string;
  year: number | null;
  month: number | null;
  message: string | null;
  recordCount: number;
  createdAt: string;
}

const typeLabels: Record<string, string> = {
  EMPLOYEES: "עובדים",
  VACATION_UTILIZATION: "חופשות",
  SALARY_COST: "עלות שכר",
  COGNOS: "COGNOS",
};

const manualReports: Array<{
  kind: InputFileKind;
  label: string;
  fileLabel: string;
}> = [
  {
    kind: "vacation",
    label: "קלוט דוח חופשות",
    fileLabel: INPUT_FILE_LABELS.vacation,
  },
  {
    kind: "salary_cost",
    label: "קלוט דוח עלות שכר",
    fileLabel: INPUT_FILE_LABELS.salary_cost,
  },
  {
    kind: "cognos",
    label: "קלוט COGNOS",
    fileLabel: INPUT_FILE_LABELS.cognos,
  },
];

export default function ImportPage() {
  const [runs, setRuns] = useState<ImportRun[]>([]);
  const [loadingKind, setLoadingKind] = useState<InputFileKind | "all" | null>(
    null
  );
  const [message, setMessage] = useState("");

  function loadRuns() {
    fetch("/api/import-runs")
      .then((r) => r.json())
      .then(setRuns);
  }

  useEffect(() => {
    loadRuns();
  }, []);

  async function importReports(kind?: InputFileKind) {
    setLoadingKind(kind ?? "all");
    setMessage("");
    const res = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(kind ? { kind } : {}),
    });
    const data = await res.json();
    setLoadingKind(null);

    if (!res.ok) {
      setMessage(data.error ?? "שגיאה בקליטה");
      return;
    }

    const parts = Object.entries(data.imported ?? {})
      .filter(([, n]) => (n as number) > 0)
      .map(([k, n]) => `${k}: ${n}`)
      .join(", ");

    setMessage(
      parts ? `קליטה הושלמה: ${parts}` : "לא נמצאו קבצים מתאימים בתיקייה קלט"
    );
    if (data.errors?.length) {
      setMessage((prev) => `${prev}. שגיאות: ${data.errors.join("; ")}`);
    }
    loadRuns();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">קליטה</h1>
        <p className="text-muted-foreground text-sm">
          עובדים — סנכרון אוטומטי מתיקייה קלט. דוחות — קליטה יזומה.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <RefreshCw className="size-5" />
            עובדים — אוטומטי
          </CardTitle>
          <CardDescription>
            שמור <code dir="ltr">{INPUT_FILE_LABELS.employees}.xlsx</code> ב
            תיקייה קלט — המערכת מסנכרנת (עדכון, עובדים חדשים, תאריך סיום).
            סנכרון גם מהדשבורד.
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FolderInput className="size-5" />
            דוחות חודשיים — יזום
          </CardTitle>
          <CardDescription>
            שים הקובץ בתיקייה קלט ולחץ קליטה. שמות קבועים + MMYYYY.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {manualReports.map((r) => (
              <Button
                key={r.kind}
                variant="outline"
                size="sm"
                disabled={loadingKind !== null}
                onClick={() => importReports(r.kind)}
              >
                {loadingKind === r.kind ? "מקליט..." : r.label}
              </Button>
            ))}
            <Button
              disabled={loadingKind !== null}
              onClick={() => importReports()}
            >
              {loadingKind === "all" ? "מקליט..." : "קלוט כל הדוחות"}
            </Button>
          </div>
          <div className="text-sm space-y-1 text-muted-foreground">
            {manualReports.map((r) => (
              <p key={r.kind}>
                <code dir="ltr">{r.fileLabel}.xlsx</code>
              </p>
            ))}
          </div>
          {message && (
            <p className="text-sm rounded-lg bg-muted px-3 py-2">{message}</p>
          )}
        </CardContent>
      </Card>

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>תאריך</TableHead>
              <TableHead>קובץ</TableHead>
              <TableHead>סוג</TableHead>
              <TableHead>תקופה</TableHead>
              <TableHead>רשומות</TableHead>
              <TableHead>סטטוס</TableHead>
              <TableHead>הודעה</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.map((run) => (
              <TableRow key={run.id}>
                <TableCell className="text-xs">
                  {new Date(run.createdAt).toLocaleString("he-IL")}
                </TableCell>
                <TableCell className="max-w-[200px] truncate">
                  {run.fileName}
                </TableCell>
                <TableCell>{typeLabels[run.fileType] ?? run.fileType}</TableCell>
                <TableCell>
                  {run.month && run.year
                    ? `${String(run.month).padStart(2, "0")}/${run.year}`
                    : "—"}
                </TableCell>
                <TableCell>{run.recordCount}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      run.status === "SUCCESS" ? "secondary" : "destructive"
                    }
                  >
                    {run.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs max-w-[240px] truncate">
                  {run.message ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
