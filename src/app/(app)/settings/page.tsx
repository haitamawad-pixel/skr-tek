"use client";

import { useEffect, useState } from "react";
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

export default function SettingsPage() {
  const [dataRoot, setDataRoot] = useState("");
  const [scanHour, setScanHour] = useState("8");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        setDataRoot(s.dataRoot ?? "");
        setScanHour(String(s.scanHour ?? 8));
      });
  }, []);

  async function save() {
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
    if (res.ok) {
      setMessage("הגדרות נשמרו");
    } else {
      const data = await res.json();
      setMessage(data.error ?? "שגיאה");
    }
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold">הגדרות</h1>
        <p className="text-muted-foreground text-sm">נתיבי רשת וסריקה אוטומטית</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">נתיב נתונים</CardTitle>
          <CardDescription>
            נתיב בסיס לתיקיות קלט, תבניות וייצוא (למשל M:\דוחות)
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
            <Label htmlFor="scanHour">שעת סריקה יומית (0–23)</Label>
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
          {message && <p className="text-sm">{message}</p>}
          <Button onClick={save} disabled={loading}>
            {loading ? "שומר..." : "שמור"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">מבנה תיקיות</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1 font-mono text-xs" dir="ltr">
          <p>{dataRoot || "./data"}/קלט/ייצוא-שכד/</p>
          <p>{dataRoot || "./data"}/קלט/חופשות/</p>
          <p>{dataRoot || "./data"}/ייצוא/חופשות/YYYY-MM/</p>
        </CardContent>
      </Card>
    </div>
  );
}
