"use client";

import { useCallback, useEffect, useState } from "react";
import type { Task, TaskPriority } from "@/types/task";

const STORAGE_KEY = "yoman-mishimot-tasks";

function loadTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Task[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks(tasks: Task[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setTasks(loadTasks());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveTasks(tasks);
    }
  }, [tasks, hydrated]);

  const addTask = useCallback(
    (title: string, description?: string, priority: TaskPriority = "medium") => {
      const trimmed = title.trim();
      if (!trimmed) return false;

      const task: Task = {
        id: crypto.randomUUID(),
        title: trimmed,
        description: description?.trim() || undefined,
        completed: false,
        priority,
        createdAt: new Date().toISOString(),
      };

      setTasks((prev) => [task, ...prev]);
      return true;
    },
    []
  );

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t
      )
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setTasks((prev) => prev.filter((t) => !t.completed));
  }, []);

  return {
    tasks,
    hydrated,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
  };
}
