export type Frequency =
  | "Weekly"
  | "Every 2 weeks"
  | "Monthly"
  | "Per term"
  | "Yearly";

export type BudgetCategory = "Needs" | "Wants" | "Savings";

export interface IncomeRowInput {
  id: string;
  source: string;
  amount: string;
  frequency: Frequency;
  monthsInTerm: string;
}

export interface ExpenseRowInput {
  id: string;
  expense: string;
  placeholder?: string;
  amount: string;
  frequency: Frequency;
  monthsInTerm: string;
}

export interface NormalizedBudgetItem {
  id: string;
  name: string;
  originalAmount: number;
  frequency: Frequency;
  monthsInTerm?: number;
  monthlyAmount: number;
}

export interface CategorizedExpenseItem extends NormalizedBudgetItem {
  category: BudgetCategory;
}

export interface CategoryGroupSummary {
  category: BudgetCategory;
  total: number;
  percentOfIncome: number;
  guidelinePercent: number;
}

export interface BudgetCheckResult {
  incomes: NormalizedBudgetItem[];
  expenses: CategorizedExpenseItem[];
  totalMonthlyIncome: number;
  totalMonthlyExpenses: number;
  netBalance: number;
  groups: CategoryGroupSummary[];
  flags: string[];
  tips: string[];
  savingsGoal: string;
  comparisonNote: string | null;
}

export interface ValidationErrors {
  bannerMessage: string | null;
  incomeAmountErrors: Record<string, string>;
  incomeSourceErrors: Record<string, string>;
  incomeTermErrors: Record<string, string>;
  expenseAmountErrors: Record<string, string>;
  expenseNameErrors: Record<string, string>;
  expenseTermErrors: Record<string, string>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
}
