"use client";

import { useActionState } from "react";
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
import { loginAction } from "./actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, null);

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
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">שם משתמש</Label>
              <Input
                id="username"
                name="username"
                required
                autoFocus
                dir="ltr"
                placeholder="admin"
                disabled={pending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">סיסמה</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                disabled={pending}
              />
            </div>
            {state?.error && (
              <p className="text-destructive text-sm text-center">{state.error}</p>
            )}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "מתחבר..." : "התחבר"}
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
