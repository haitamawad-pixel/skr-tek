"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  department: string | null;
  idNumber: string | null;
  globalBudgetCode: string | null;
  startDate: string | null;
  onboarding: { completedAt: string | null } | null;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    fetch("/api/employees")
      .then((r) => r.json())
      .then(setEmployees);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">עובדים</h1>
        <p className="text-muted-foreground text-sm">
          מאגר בסיס — {employees.length} עובדים
        </p>
      </div>

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>מספר</TableHead>
              <TableHead>שם</TableHead>
              <TableHead>ת.ז.</TableHead>
              <TableHead>מחלקה</TableHead>
              <TableHead>תקציב גלובלי</TableHead>
              <TableHead>שאלון</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.map((e) => (
              <TableRow key={e.id}>
                <TableCell>{e.employeeNumber}</TableCell>
                <TableCell>{e.firstName} {e.lastName}</TableCell>
                <TableCell>{e.idNumber ?? "—"}</TableCell>
                <TableCell>{e.department ?? "—"}</TableCell>
                <TableCell>{e.globalBudgetCode ?? "—"}</TableCell>
                <TableCell>
                  {e.onboarding?.completedAt ? (
                    <Badge variant="secondary">הושלם</Badge>
                  ) : (
                    <Badge>ממתין</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {!e.onboarding?.completedAt && (
                    <Link
                      href={`/employees/${e.id}/onboarding`}
                      className="inline-flex h-7 items-center rounded-lg border px-2.5 text-[0.8rem] hover:bg-muted"
                    >
                      שאלון
                    </Link>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
