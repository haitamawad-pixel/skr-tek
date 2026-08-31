"use client";

import { useEffect, useState } from "react";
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

export default function SettingsPage() {
  const [dataRoot, setDataRoot] = useState("");
  const [scanHour, setScanHour] = useState("8");
  const [personalExportPath, setPersonalExportPath] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        setDataRoot(s.dataRoot ?? "");
        setScanHour(String(s.scanHour ?? 8));
        setPersonalExportPath(s.personalExportPath ?? "");
        setIsAdmin(Boolean(s.isAdmin));
      });
  }, []);

  async function savePersonal() {
    setLoading(true);
    setMessage("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personalExportPath }),
    });
    setLoading(false);
    setMessage(res.ok ? "נתיב שמירה אישי נשמר" : "שגיאה בשמירה");
  }

  async function saveAdmin() {
    setLoading(true);
    setMessage("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dataRoot,
        scanHour: parseInt(scanHour, 10),
      }),
    });
    setLoading(false);
    if (res.ok) setMessage("הגדרות מערכת נשמרו");
    else {
      const data = await res.json();
      setMessage(data.error ?? "שגיאה");
    }
  }

  const root = dataRoot || "M:\\דוחות";

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold">הגדרות</h1>
        <p className="text-muted-foreground text-sm">
          נתיב שמירה אישי ונתיב מערכת (מנהל)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">נתיב שמירה אישי</CardTitle>
          <CardDescription>
            תיקייה במחשבך לעותקים של דוחות שאתה מפיק (אופציונלי)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="personalExportPath">נתיב שמירה</Label>
            <Input
              id="personalExportPath"
              value={personalExportPath}
              onChange={(e) => setPersonalExportPath(e.target.value)}
              dir="ltr"
              placeholder="M:\דוחות\יצוא\משתמש"
            />
          </div>
          <Button onClick={savePersonal} disabled={loading}>
            שמור נתיב אישי
          </Button>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">נתיב מערכת (מנהל)</CardTitle>
            <CardDescription>
              נתיב בסיס על השרת — למשל M:\דוחות
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="dataRoot">נתיב רשת</Label>
              <Input
                id="dataRoot"
                value={dataRoot}
                onChange={(e) => setDataRoot(e.target.value)}
                dir="ltr"
                placeholder="M:\דוחות"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scanHour">שעת סנכרון עובדים יומי (0–23)</Label>
              <Input
                id="scanHour"
                type="number"
                min={0}
                max={23}
                value={scanHour}
                onChange={(e) => setScanHour(e.target.value)}
                className="w-24"
              />
            </div>
            <Button onClick={saveAdmin} disabled={loading}>
              שמור הגדרות מערכת
            </Button>
          </CardContent>
        </Card>
      )}

      {message && <p className="text-sm">{message}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">מבנה תיקיות</CardTitle>
        </CardHeader>
        <CardContent
          className="text-muted-foreground space-y-1 font-mono text-xs"
          dir="ltr"
        >
          <p>{root}/קלט/עובדים 012026.xlsx</p>
          <p>{root}/קלט/דוח חופשות 012026.xlsx</p>
          <p>{root}/קלט/דוח עלות שכר 012026.xlsx</p>
          <p>{root}/קלט/COGNOS 012026.xlsx</p>
          <p>{root}/תבניות/תבנית COGNOS.xlsx</p>
          <p>{root}/דוח ניצול חופשה/2026/</p>
          <p>{root}/ייצוא/COGNOS 012026.xlsx</p>
        </CardContent>
      </Card>
    </div>
  );
}
