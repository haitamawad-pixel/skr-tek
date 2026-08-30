"use client";

import { useState } from "react";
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

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      if (!res.ok) {
        let message = "שגיאה בהתחברות";
        try {
          const data = await res.json();
          message = data.error ?? message;
        } catch {
          message = "השרת לא זמין — ודא שהאפליקציה רצה (npm run dev)";
        }
        setError(message);
        setLoading(false);
        return;
      }

      // מעבר מלא כדי שה-cookie של ההתחברות ייטען לפני הדשבורד
      window.location.href = "/dashboard";
    } catch {
      setError("לא ניתן להתחבר לשרת — ודא שהאפליקציה רצה על http://127.0.0.1:43123");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold">
            שט
          </div>
          <CardTitle className="text-2xl">שכר-טק</CardTitle>
          <CardDescription>מערכת מעקבים ודוחות לחשב שכר</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">שם משתמש</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                dir="ltr"
                placeholder="admin"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">סיסמה</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && (
              <p className="text-destructive text-sm text-center">{error}</p>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "מתחבר..." : "התחבר"}
            </Button>
            <p className="text-muted-foreground text-center text-xs">
              ברירת מחדל: admin / admin123
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
