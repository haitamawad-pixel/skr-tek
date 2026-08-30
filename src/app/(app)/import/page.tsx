"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INPUT_FILE_LABELS } from "@/lib/file-patterns";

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

export default function ImportPage() {
  const [runs, setRuns] = useState<ImportRun[]>([]);

  useEffect(() => {
    fetch("/api/import-runs")
      .then((r) => r.json())
      .then(setRuns);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">קליטה</h1>
        <p className="text-muted-foreground text-sm">
          קבצי קלט בתיקייה קלט — שמות קבועים + MMYYYY
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">שמות קבצים נדרשים</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          {Object.values(INPUT_FILE_LABELS).map((label) => (
            <p key={label}>
              <code dir="ltr">{label}.xlsx</code>
            </p>
          ))}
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
