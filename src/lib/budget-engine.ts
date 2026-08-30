import type {
  BudgetAllocation,
  BudgetRule,
  GeneratedBudget,
  MonthlyComparisonReport,
  SalaryEntry,
  SalarySummaryReport,
} from "@/types/finance";

export function generateBudget(
  baseAmount: number,
  rules: BudgetRule[],
  baseLabel = "שכר ברוטו",
  period?: string
): GeneratedBudget {
  const enabled = [...rules]
    .filter((r) => r.enabled)
    .sort((a, b) => a.order - b.order);

  let remaining = baseAmount;
  const allocations: BudgetAllocation[] = [];

  for (const rule of enabled) {
    let amount =
      rule.type === "percentage"
        ? Math.round((baseAmount * rule.value) / 100)
        : rule.value;

    amount = Math.min(Math.max(0, amount), remaining);

    if (amount > 0) {
      allocations.push({
        ruleId: rule.id,
        ruleName: rule.name,
        amount,
        percentage: baseAmount > 0 ? (amount / baseAmount) * 100 : 0,
        color: rule.color,
      });
      remaining -= amount;
    }
  }

  return {
    baseAmount,
    baseLabel,
    period,
    allocations,
    remainder: remaining,
    totalAllocated: baseAmount - remaining,
  };
}

export function sortSalaries(entries: SalaryEntry[]): SalaryEntry[] {
  return [...entries].sort((a, b) => b.period.localeCompare(a.period));
}

export function buildSalarySummary(entries: SalaryEntry[]): SalarySummaryReport {
  const sorted = sortSalaries(entries);
  const totalGross = sorted.reduce((sum, e) => sum + e.grossAmount, 0);
  const averageGross =
    sorted.length > 0 ? Math.round(totalGross / sorted.length) : 0;

  let growthRate: number | undefined;
  if (sorted.length >= 2) {
    const latest = sorted[0].grossAmount;
    const previous = sorted[1].grossAmount;
    if (previous > 0) {
      growthRate = ((latest - previous) / previous) * 100;
    }
  }

  return {
    entries: sorted,
    totalGross,
    averageGross,
    growthRate,
    latestPeriod: sorted[0]?.period,
  };
}

export function buildMonthlyComparison(
  entries: SalaryEntry[],
  rules: BudgetRule[]
): MonthlyComparisonReport {
  const sorted = sortSalaries(entries);
  const current = sorted[0] ?? null;
  const previous = sorted[1] ?? null;

  let grossChange = 0;
  let grossChangePercent = 0;

  if (current && previous) {
    grossChange = current.grossAmount - previous.grossAmount;
    if (previous.grossAmount > 0) {
      grossChangePercent = (grossChange / previous.grossAmount) * 100;
    }
  }

  return {
    current,
    previous,
    grossChange,
    grossChangePercent,
    budgetCurrent: current
      ? generateBudget(
          current.grossAmount,
          rules,
          "שכר ברוטו",
          current.period
        )
      : undefined,
    budgetPrevious: previous
      ? generateBudget(
          previous.grossAmount,
          rules,
          "שכר ברוטו",
          previous.period
        )
      : undefined,
  };
}

export function periodLabel(period: string): string {
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return new Intl.DateTimeFormat("he-IL", {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function currentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
