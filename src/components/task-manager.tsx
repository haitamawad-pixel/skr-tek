"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ListTodo,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useTasks } from "@/hooks/use-tasks";
import type { TaskFilter, TaskPriority } from "@/types/task";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  high: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
};

const FILTER_LABELS: Record<TaskFilter, string> = {
  all: "הכל",
  active: "פעילות",
  completed: "הושלמו",
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function TaskManager() {
  const { tasks, hydrated, addTask, toggleTask, deleteTask, clearCompleted } =
    useTasks();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    switch (filter) {
      case "active":
        return tasks.filter((t) => !t.completed);
      case "completed":
        return tasks.filter((t) => t.completed);
      default:
        return tasks;
    }
  }, [tasks, filter]);

  const stats = useMemo(
    () => ({
      total: tasks.length,
      active: tasks.filter((t) => !t.completed).length,
      completed: tasks.filter((t) => t.completed).length,
    }),
    [tasks]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (addTask(title, description, priority)) {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setShowForm(false);
    }
  }

  function confirmDelete() {
    if (deleteTarget) {
      deleteTask(deleteTarget);
      setDeleteTarget(null);
    }
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <ListTodo className="size-5 animate-pulse" />
          <span>טוען משימות...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <header className="space-y-2 text-center sm:text-right">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ListTodo className="size-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            יומן משימות
          </h1>
        </div>
        <p className="text-muted-foreground text-sm sm:text-base">
          נהל את המשימות שלך — הנתונים נשמרים מקומית במחשב
        </p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 bg-gradient-to-br from-indigo-500/10 to-indigo-600/5 shadow-sm">
          <CardContent className="p-4 text-center sm:text-right">
            <p className="text-muted-foreground text-xs">סה״כ</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-amber-500/10 to-amber-600/5 shadow-sm">
          <CardContent className="p-4 text-center sm:text-right">
            <p className="text-muted-foreground text-xs">פעילות</p>
            <p className="text-2xl font-bold">{stats.active}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 shadow-sm">
          <CardContent className="p-4 text-center sm:text-right">
            <p className="text-muted-foreground text-xs">הושלמו</p>
            <p className="text-2xl font-bold">{stats.completed}</p>
          </CardContent>
        </Card>
      </div>

      {!showForm ? (
        <Button
          className="w-full gap-2"
          size="lg"
          onClick={() => setShowForm(true)}
        >
          <Plus className="size-4" />
          משימה חדשה
        </Button>
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">הוסף משימה</CardTitle>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowForm(false)}
                aria-label="סגור"
              >
                <X className="size-4" />
              </Button>
            </div>
            <CardDescription>הזן פרטי המשימה ולחץ שמור</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="title" className="text-sm font-medium">
                  שם המשימה
                </label>
                <Input
                  id="title"
                  placeholder="למשל: לשלוח דוח ללקוח"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="description" className="text-sm font-medium">
                  תיאור (אופציונלי)
                </label>
                <Input
                  id="description"
                  placeholder="פרטים נוספים..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <span className="text-sm font-medium">דחיפות</span>
                <div className="flex flex-wrap gap-2">
                  {(["low", "medium", "high"] as TaskPriority[]).map((p) => (
                    <Button
                      key={p}
                      type="button"
                      variant={priority === p ? "default" : "outline"}
                      size="sm"
                      onClick={() => setPriority(p)}
                    >
                      {PRIORITY_LABELS[p]}
                    </Button>
                  ))}
                </div>
              </div>
              <Button type="submit" className="w-full">
                שמור משימה
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "completed"] as TaskFilter[]).map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
            >
              {FILTER_LABELS[f]}
            </Button>
          ))}
        </div>
        {stats.completed > 0 && (
          <Button variant="ghost" size="sm" onClick={clearCompleted}>
            נקה הושלמו
          </Button>
        )}
      </div>

      {filteredTasks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Circle className="size-10 text-muted-foreground/50" />
            <div>
              <p className="font-medium">
                {filter === "all" && tasks.length === 0
                  ? "אין משימות עדיין"
                  : "אין משימות בקטגוריה זו"}
              </p>
              <p className="text-muted-foreground text-sm">
                {filter === "all" && tasks.length === 0
                  ? "לחץ על «משימה חדשה» כדי להתחיל"
                  : "נסה לבחור מסנן אחר"}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {filteredTasks.map((task) => (
            <li key={task.id}>
              <Card
                className={`transition-opacity ${task.completed ? "opacity-75" : ""}`}
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <Checkbox
                    checked={task.completed}
                    onCheckedChange={() => toggleTask(task.id)}
                    className="mt-0.5"
                    aria-label={
                      task.completed ? "סמן כלא הושלם" : "סמן כהושלם"
                    }
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-medium ${task.completed ? "line-through text-muted-foreground" : ""}`}
                      >
                        {task.title}
                      </span>
                      <Badge
                        variant="secondary"
                        className={PRIORITY_STYLES[task.priority]}
                      >
                        {PRIORITY_LABELS[task.priority]}
                      </Badge>
                      {task.completed && (
                        <CheckCircle2 className="size-4 text-emerald-600" />
                      )}
                    </div>
                    {task.description && (
                      <p className="text-muted-foreground text-sm">
                        {task.description}
                      </p>
                    )}
                    <p className="text-muted-foreground text-xs">
                      {task.completed && task.completedAt
                        ? `הושלם ${formatDate(task.completedAt)}`
                        : `נוצר ${formatDate(task.createdAt)}`}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() => setDeleteTarget(task.id)}
                    aria-label="מחק משימה"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>מחיקת משימה</DialogTitle>
            <DialogDescription>
              המשימה תימחק לצמיתות מהמחשב. לא ניתן לשחזר.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              ביטול
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              מחק
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
