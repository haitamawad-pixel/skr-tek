export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  done: boolean;
  createdAt: number;
}

export const STORAGE_KEY = "my-tasks-v1";

export const priorityLabels: Record<Priority, string> = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
};

export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Task[]) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // storage full or unavailable — nothing actionable to do
  }
}
