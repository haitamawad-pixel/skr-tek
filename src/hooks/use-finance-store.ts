"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  BudgetRule,
  DEFAULT_RULES,
  SalaryEntry,
  SavedReport,
} from "@/types/finance";
import { DEFAULT_RULES as defaultRules } from "@/types/finance";

const STORAGE_KEY = "salary-budget-manager";

interface FinanceStore {
  salaries: SalaryEntry[];
  rules: BudgetRule[];
  reports: SavedReport[];
}

const emptyStore: FinanceStore = {
  salaries: [],
  rules: defaultRules,
  reports: [],
};

function loadStore(): FinanceStore {
  if (typeof window === "undefined") return emptyStore;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore;
    const parsed = JSON.parse(raw) as FinanceStore;
    return {
      salaries: parsed.salaries ?? [],
      rules: parsed.rules?.length ? parsed.rules : defaultRules,
      reports: parsed.reports ?? [],
    };
  } catch {
    return emptyStore;
  }
}

function saveStore(store: FinanceStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function useFinanceStore() {
  const [store, setStore] = useState<FinanceStore>(emptyStore);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveStore(store);
  }, [store, hydrated]);

  const addSalary = useCallback(
    (period: string, grossAmount: number, netAmount?: number, notes?: string) => {
      const entry: SalaryEntry = {
        id: crypto.randomUUID(),
        period,
        grossAmount,
        netAmount,
        notes: notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        salaries: [
          entry,
          ...prev.salaries.filter((s) => s.period !== period),
        ],
      }));
      return entry;
    },
    []
  );

  const deleteSalary = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      salaries: prev.salaries.filter((s) => s.id !== id),
    }));
  }, []);

  const addRule = useCallback((rule: Omit<BudgetRule, "id">) => {
    const newRule: BudgetRule = { ...rule, id: crypto.randomUUID() };
    setStore((prev) => ({
      ...prev,
      rules: [...prev.rules, newRule],
    }));
    return newRule;
  }, []);

  const updateRule = useCallback((id: string, patch: Partial<BudgetRule>) => {
    setStore((prev) => ({
      ...prev,
      rules: prev.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  const deleteRule = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      rules: prev.rules.filter((r) => r.id !== id),
    }));
  }, []);

  const reorderRule = useCallback((id: string, direction: "up" | "down") => {
    setStore((prev) => {
      const sorted = [...prev.rules].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((r) => r.id === id);
      if (index < 0) return prev;
      const swapIndex = direction === "up" ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= sorted.length) return prev;

      const reordered = sorted.map((r, i) => {
        if (i === index) return { ...r, order: sorted[swapIndex].order };
        if (i === swapIndex) return { ...r, order: sorted[index].order };
        return r;
      });

      return { ...prev, rules: reordered };
    });
  }, []);

  const saveReport = useCallback((report: SavedReport) => {
    setStore((prev) => ({
      ...prev,
      reports: [report, ...prev.reports].slice(0, 50),
    }));
  }, []);

  const deleteReport = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      reports: prev.reports.filter((r) => r.id !== id),
    }));
  }, []);

  return {
    salaries: store.salaries,
    rules: store.rules,
    reports: store.reports,
    hydrated,
    addSalary,
    deleteSalary,
    addRule,
    updateRule,
    deleteRule,
    reorderRule,
    saveReport,
    deleteReport,
  };
}
