export interface SalaryEntry {
  id: string;
  period: string; // YYYY-MM
  grossAmount: number;
  netAmount?: number;
  notes?: string;
  createdAt: string;
}

export type RuleType = "percentage" | "fixed";

export interface BudgetRule {
  id: string;
  name: string;
  type: RuleType;
  value: number;
  order: number;
  enabled: boolean;
  color: string;
}

export interface BudgetAllocation {
  ruleId: string;
  ruleName: string;
  amount: number;
  percentage: number;
  color: string;
}

export interface GeneratedBudget {
  baseAmount: number;
  baseLabel: string;
  period?: string;
  allocations: BudgetAllocation[];
  remainder: number;
  totalAllocated: number;
}

export type ReportType = "salary-summary" | "budget-allocation" | "monthly-comparison";

export interface SavedReport {
  id: string;
  type: ReportType;
  title: string;
  generatedAt: string;
  period?: string;
  data: GeneratedBudget | SalarySummaryReport | MonthlyComparisonReport;
}

export interface SalarySummaryReport {
  entries: SalaryEntry[];
  totalGross: number;
  averageGross: number;
  growthRate?: number;
  latestPeriod?: string;
}

export interface MonthlyComparisonReport {
  current: SalaryEntry | null;
  previous: SalaryEntry | null;
  grossChange: number;
  grossChangePercent: number;
  budgetCurrent?: GeneratedBudget;
  budgetPrevious?: GeneratedBudget;
}

export const RULE_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
] as const;

export const DEFAULT_RULES: BudgetRule[] = [
  {
    id: "rule-housing",
    name: "דיור",
    type: "percentage",
    value: 30,
    order: 0,
    enabled: true,
    color: RULE_COLORS[0],
  },
  {
    id: "rule-food",
    name: "מזון",
    type: "percentage",
    value: 15,
    order: 1,
    enabled: true,
    color: RULE_COLORS[1],
  },
  {
    id: "rule-transport",
    name: "תחבורה",
    type: "percentage",
    value: 10,
    order: 2,
    enabled: true,
    color: RULE_COLORS[2],
  },
  {
    id: "rule-savings",
    name: "חיסכון",
    type: "percentage",
    value: 20,
    order: 3,
    enabled: true,
    color: RULE_COLORS[3],
  },
];
