"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string;
  onboarding: Record<string, unknown> | null;
}

export default function OnboardingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [salaryAfterProbation, setSalaryAfterProbation] = useState(false);
  const [salaryAmount, setSalaryAmount] = useState("");
  const [salaryMonth, setSalaryMonth] = useState("");
  const [salaryYear, setSalaryYear] = useState("2026");
  const [persistenceBonus, setPersistenceBonus] = useState(false);
  const [persistenceInstallments, setPersistenceInstallments] = useState("");
  const [persistenceAmount, setPersistenceAmount] = useState("");
  const [persistenceInterval, setPersistenceInterval] = useState("");
  const [friendReferral, setFriendReferral] = useState(false);
  const [referrerName, setReferrerName] = useState("");
  const [referralAmount, setReferralAmount] = useState("");
  const [referralInterval, setReferralInterval] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    params.then((p) => {
      setEmployeeId(p.id);
      fetch(`/api/employees/${p.id}/onboarding`)
        .then((r) => r.json())
        .then(setEmployee);
    });
  }, [params]);

  async function save() {
    setSaving(true);
    await fetch(`/api/employees/${employeeId}/onboarding`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        salaryAfterProbation,
        salaryAmount,
        salaryEffectiveMonth: salaryMonth,
        salaryEffectiveYear: salaryYear,
        persistenceBonus,
        persistenceInstallments,
        persistenceAmount,
        persistenceIntervalMonths: persistenceInterval,
        friendReferral,
        referrerName,
        referralBonusAmount: referralAmount,
        referralIntervalMonths: referralInterval,
      }),
    });
    setSaving(false);
    router.push("/employees");
    router.refresh();
  }

  if (!employee) {
    return <p className="text-muted-foreground">טוען...</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">שאלון עובד חדש</h1>
        <p className="text-muted-foreground">
          {employee.firstName} {employee.lastName} — מספר {employee.employeeNumber}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>① עדכון שכר אחרי תקופת עבודה?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button
              variant={!salaryAfterProbation ? "default" : "outline"}
              size="sm"
              onClick={() => setSalaryAfterProbation(false)}
            >
              לא
            </Button>
            <Button
              variant={salaryAfterProbation ? "default" : "outline"}
              size="sm"
              onClick={() => setSalaryAfterProbation(true)}
            >
              כן
            </Button>
          </div>
          {salaryAfterProbation && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>שכר עדכני</Label>
                <Input value={salaryAmount} onChange={(e) => setSalaryAmount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>חודש תחילה</Label>
                <Input value={salaryMonth} onChange={(e) => setSalaryMonth(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>שנה</Label>
                <Input value={salaryYear} onChange={(e) => setSalaryYear(e.target.value)} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>② זכאי למענק התמדה?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button
              variant={!persistenceBonus ? "default" : "outline"}
              size="sm"
              onClick={() => setPersistenceBonus(false)}
            >
              לא
            </Button>
            <Button
              variant={persistenceBonus ? "default" : "outline"}
              size="sm"
              onClick={() => setPersistenceBonus(true)}
            >
              כן
            </Button>
          </div>
          {persistenceBonus && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>מספר פעימות</Label>
                <Input
                  value={persistenceInstallments}
                  onChange={(e) => setPersistenceInstallments(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>סכום בכל פעימה</Label>
                <Input
                  value={persistenceAmount}
                  onChange={(e) => setPersistenceAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>תקופה (חודשים)</Label>
                <Input
                  value={persistenceInterval}
                  onChange={(e) => setPersistenceInterval(e.target.value)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>③ גוייס במבצע חבר מביא חבר?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button
              variant={!friendReferral ? "default" : "outline"}
              size="sm"
              onClick={() => setFriendReferral(false)}
            >
              לא
            </Button>
            <Button
              variant={friendReferral ? "default" : "outline"}
              size="sm"
              onClick={() => setFriendReferral(true)}
            >
              כן
            </Button>
          </div>
          {friendReferral && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>חבר מגייס</Label>
                <Input value={referrerName} onChange={(e) => setReferrerName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>סכום מענק</Label>
                <Input value={referralAmount} onChange={(e) => setReferralAmount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>תקופה (חודשים)</Label>
                <Input
                  value={referralInterval}
                  onChange={(e) => setReferralInterval(e.target.value)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? "שומר..." : "שמור שאלון"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/employees")}>
          ביטול
        </Button>
      </div>
    </div>
  );
}
