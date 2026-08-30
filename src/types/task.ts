export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: TaskPriority;
  createdAt: string;
  completedAt?: string;
}

export type TaskFilter = "all" | "active" | "completed";
