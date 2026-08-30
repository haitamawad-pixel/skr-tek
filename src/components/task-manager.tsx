"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Pencil, Plus, Search, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  loadTasks,
  priorityLabels,
  saveTasks,
  type Priority,
  type Task,
} from "@/lib/tasks";
import { cn } from "@/lib/utils";

type Filter = "all" | "active" | "done";

const filterLabels: Record<Filter, string> = {
  all: "הכול",
  active: "פתוחות",
  done: "הושלמו",
};

const priorityBadgeClass: Record<Priority, string> = {
  high: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  low: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
};

const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("medium");

  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const [editing, setEditing] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editPriority, setEditPriority] = useState<Priority>("medium");

  useEffect(() => {
    setTasks(loadTasks());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveTasks(tasks);
  }, [tasks, loaded]);

  const addTask = () => {
    const title = newTitle.trim();
    if (!title) return;
    const task: Task = {
      id: crypto.randomUUID(),
      title,
      notes: "",
      priority: newPriority,
      done: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [task, ...prev]);
    setNewTitle("");
  };

  const toggleTask = (id: string, done: boolean) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done } : t)));
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setEditTitle(task.title);
    setEditNotes(task.notes);
    setEditPriority(task.priority);
  };

  const saveEdit = () => {
    if (!editing) return;
    const title = editTitle.trim();
    if (!title) return;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === editing.id
          ? { ...t, title, notes: editNotes.trim(), priority: editPriority }
          : t,
      ),
    );
    setEditing(null);
  };

  const clearDone = () => {
    setTasks((prev) => prev.filter((t) => !t.done));
  };

  const visibleTasks = useMemo(() => {
    const q = query.trim();
    return tasks
      .filter((t) => {
        if (filter === "active" && t.done) return false;
        if (filter === "done" && !t.done) return false;
        if (q && !t.title.includes(q) && !t.notes.includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (a.priority !== b.priority)
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        return b.createdAt - a.createdAt;
      });
  }, [tasks, filter, query]);

  const openCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.length - openCount;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">המשימות שלי</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tasks.length === 0
            ? "נהלו את היום שלכם — הכול נשמר אצלכם במחשב."
            : `${openCount} משימות פתוחות, ${doneCount} הושלמו.`}
        </p>
      </header>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              addTask();
            }}
          >
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="מה צריך לעשות? למשל: לקבוע תור לרופא"
              aria-label="משימה חדשה"
              className="flex-1"
            />
            <div className="flex gap-2">
              <Select
                value={newPriority}
                onValueChange={(v) => setNewPriority(v as Priority)}
              >
                <SelectTrigger className="w-32" aria-label="עדיפות">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">{priorityLabels.high}</SelectItem>
                  <SelectItem value="medium">{priorityLabels.medium}</SelectItem>
                  <SelectItem value="low">{priorityLabels.low}</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={!newTitle.trim()}>
                <Plus className="size-4" />
                הוספה
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {(Object.keys(filterLabels) as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                filter === f
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {filterLabels[f]}
            </button>
          ))}
        </div>
        <div className="relative sm:w-56">
          <Search className="absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש משימה…"
            aria-label="חיפוש"
            className="pe-9"
          />
        </div>
      </div>

      {!loaded ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-14 text-center">
          {tasks.length === 0 ? (
            <>
              <ClipboardList className="size-10 text-muted-foreground" />
              <div>
                <p className="font-medium">עדיין אין משימות</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  הוסיפו את המשימה הראשונה שלכם בשדה למעלה.
                </p>
              </div>
            </>
          ) : (
            <>
              <Search className="size-10 text-muted-foreground" />
              <div>
                <p className="font-medium">לא נמצאו משימות מתאימות</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  נסו לשנות את הסינון או את מילות החיפוש.
                </p>
              </div>
            </>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {visibleTasks.map((task) => (
            <li key={task.id}>
              <Card className={cn(task.done && "opacity-60")}>
                <CardContent className="flex items-start gap-3 py-4">
                  <Checkbox
                    checked={task.done}
                    onCheckedChange={(v) => toggleTask(task.id, v === true)}
                    aria-label={task.done ? "סימון כלא הושלמה" : "סימון כהושלמה"}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "font-medium break-words",
                          task.done && "line-through text-muted-foreground",
                        )}
                      >
                        {task.title}
                      </span>
                      <Badge
                        variant="secondary"
                        className={priorityBadgeClass[task.priority]}
                      >
                        {priorityLabels[task.priority]}
                      </Badge>
                    </div>
                    {task.notes && (
                      <p className="mt-1 text-sm text-muted-foreground break-words">
                        {task.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(task)}
                      aria-label="עריכת משימה"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteTask(task.id)}
                      aria-label="מחיקת משימה"
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {doneCount > 0 && (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" size="sm" onClick={clearDone}>
            <CheckCircle2 className="size-4" />
            ניקוי {doneCount} משימות שהושלמו
          </Button>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>עריכת משימה</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveEdit();
            }}
          >
            <div className="space-y-2">
              <label htmlFor="edit-title" className="text-sm font-medium">
                כותרת
              </label>
              <Input
                id="edit-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="edit-notes" className="text-sm font-medium">
                הערות
              </label>
              <Textarea
                id="edit-notes"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="פרטים נוספים על המשימה (לא חובה)"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">עדיפות</label>
              <Select
                value={editPriority}
                onValueChange={(v) => setEditPriority(v as Priority)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">{priorityLabels.high}</SelectItem>
                  <SelectItem value="medium">{priorityLabels.medium}</SelectItem>
                  <SelectItem value="low">{priorityLabels.low}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                ביטול
              </Button>
              <Button type="submit" disabled={!editTitle.trim()}>
                שמירה
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
