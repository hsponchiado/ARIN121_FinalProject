import type {
  BudgetCategory,
  CategoryGroupSummary,
  CategorizedExpenseItem,
  ExpenseRowInput,
  Frequency,
  IncomeRowInput,
  NormalizedBudgetItem,
  ValidationErrors,
} from "../types/budget";

export const FREQUENCY_OPTIONS: Frequency[] = [
  "Weekly",
  "Every 2 weeks",
  "Monthly",
  "Per term",
  "Yearly",
];

export const GUIDELINE_PERCENT: Record<BudgetCategory, number> = {
  Needs: 50,
  Wants: 30,
  Savings: 20,
};

export function roundToCent(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundPercent(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function formatCurrency(amount: number): string {
  const abs = Math.abs(roundToCent(amount));
  return `$${abs.toLocaleString("en-CA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function toMonthlyAmount(
  amount: number,
  frequency: Frequency,
  monthsInTerm = 4
): number {
  let monthly: number;
  switch (frequency) {
    case "Weekly":
      monthly = (amount * 52) / 12;
      break;
    case "Every 2 weeks":
      monthly = (amount * 26) / 12;
      break;
    case "Monthly":
      monthly = amount;
      break;
    case "Per term":
      monthly = amount / (monthsInTerm > 0 ? monthsInTerm : 4);
      break;
    case "Yearly":
      monthly = amount / 12;
      break;
  }
  return roundToCent(monthly);
}

export function validateBudgetInputs(
  incomes: IncomeRowInput[],
  expenses: ExpenseRowInput[]
): {
  isValid: boolean;
  errors: ValidationErrors;
  normalizedIncomes: NormalizedBudgetItem[];
  normalizedExpenses: NormalizedBudgetItem[];
} {
  const errors: ValidationErrors = {
    bannerMessage: null,
    incomeAmountErrors: {},
    incomeSourceErrors: {},
    incomeTermErrors: {},
    expenseAmountErrors: {},
    expenseNameErrors: {},
    expenseTermErrors: {},
  };

  let hasFieldErrors = false;
  const normalizedIncomes: NormalizedBudgetItem[] = [];
  const normalizedExpenses: NormalizedBudgetItem[] = [];

  for (const row of incomes) {
    const trimmedSource = row.source.trim();
    const trimmedAmount = row.amount.trim();
    const hasAmount = trimmedAmount !== "";
    const parsedAmount = Number(trimmedAmount);
    const isRowFilled = trimmedSource !== "" || hasAmount;

    if (!isRowFilled) {
      continue;
    }

    if (trimmedSource === "") {
      errors.incomeSourceErrors[row.id] = "Enter an income source";
      hasFieldErrors = true;
    }

    if (!hasAmount || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      errors.incomeAmountErrors[row.id] =
        !hasAmount
          ? "Enter an amount"
          : parsedAmount < 0
            ? "Amount cannot be negative"
            : "Enter a valid number";
      hasFieldErrors = true;
    }

    let termMonths = 4;
    if (row.frequency === "Per term") {
      const parsedMonths = Number(row.monthsInTerm.trim());
      if (
        row.monthsInTerm.trim() === "" ||
        Number.isNaN(parsedMonths) ||
        parsedMonths <= 0
      ) {
        errors.incomeTermErrors[row.id] = "Enter months (1 or more)";
        hasFieldErrors = true;
      } else {
        termMonths = parsedMonths;
      }
    }

    if (
      trimmedSource !== "" &&
      hasAmount &&
      !Number.isNaN(parsedAmount) &&
      parsedAmount >= 0 &&
      (row.frequency !== "Per term" || termMonths > 0)
    ) {
      normalizedIncomes.push({
        id: row.id,
        name: trimmedSource,
        originalAmount: roundToCent(parsedAmount),
        frequency: row.frequency,
        monthsInTerm: row.frequency === "Per term" ? termMonths : undefined,
        monthlyAmount: toMonthlyAmount(parsedAmount, row.frequency, termMonths),
      });
    }
  }

  for (const row of expenses) {
    const trimmedName = row.expense.trim();
    const trimmedAmount = row.amount.trim();
    const hasAmount = trimmedAmount !== "";
    const parsedAmount = Number(trimmedAmount);

    // If this is a starter placeholder row (e.g., Rent, Groceries, Phone, Transit)
    // and the user did not enter a custom name or an amount, treat it as an empty placeholder row.
    const isRowFilled = trimmedName !== "" || hasAmount;
    if (!isRowFilled) {
      continue;
    }

    const effectiveName = trimmedName || row.placeholder || "";
    if (effectiveName === "") {
      errors.expenseNameErrors[row.id] = "Enter an expense name";
      hasFieldErrors = true;
    }

    if (!hasAmount || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      errors.expenseAmountErrors[row.id] =
        !hasAmount
          ? "Enter an amount"
          : parsedAmount < 0
            ? "Amount cannot be negative"
            : "Enter a valid number";
      hasFieldErrors = true;
    }

    let termMonths = 4;
    if (row.frequency === "Per term") {
      const parsedMonths = Number(row.monthsInTerm.trim());
      if (
        row.monthsInTerm.trim() === "" ||
        Number.isNaN(parsedMonths) ||
        parsedMonths <= 0
      ) {
        errors.expenseTermErrors[row.id] = "Enter months (1 or more)";
        hasFieldErrors = true;
      } else {
        termMonths = parsedMonths;
      }
    }

    if (
      effectiveName !== "" &&
      hasAmount &&
      !Number.isNaN(parsedAmount) &&
      parsedAmount >= 0 &&
      (row.frequency !== "Per term" || termMonths > 0)
    ) {
      normalizedExpenses.push({
        id: row.id,
        name: effectiveName,
        originalAmount: roundToCent(parsedAmount),
        frequency: row.frequency,
        monthsInTerm: row.frequency === "Per term" ? termMonths : undefined,
        monthlyAmount: toMonthlyAmount(parsedAmount, row.frequency, termMonths),
      });
    }
  }

  const totalPositiveIncome = normalizedIncomes.reduce(
    (sum, item) => sum + item.monthlyAmount,
    0
  );

  if (hasFieldErrors) {
    errors.bannerMessage =
      "Please fix the highlighted fields before checking your budget.";
    return {
      isValid: false,
      errors,
      normalizedIncomes,
      normalizedExpenses,
    };
  }

  if (normalizedIncomes.length === 0 || totalPositiveIncome <= 0) {
    errors.bannerMessage =
      "Add at least one income source with an amount so we can check your budget.";
    return {
      isValid: false,
      errors,
      normalizedIncomes,
      normalizedExpenses,
    };
  }

  return {
    isValid: true,
    errors,
    normalizedIncomes,
    normalizedExpenses,
  };
}

export function calculateBudgetSummary(
  incomes: NormalizedBudgetItem[],
  categorizedExpenses: CategorizedExpenseItem[]
): {
  totalMonthlyIncome: number;
  totalMonthlyExpenses: number;
  netBalance: number;
  groups: CategoryGroupSummary[];
} {
  const totalMonthlyIncome = roundToCent(
    incomes.reduce((sum, item) => sum + item.monthlyAmount, 0)
  );
  const totalMonthlyExpenses = roundToCent(
    categorizedExpenses.reduce((sum, item) => sum + item.monthlyAmount, 0)
  );
  const netBalance = roundToCent(totalMonthlyIncome - totalMonthlyExpenses);

  const categories: BudgetCategory[] = ["Needs", "Wants", "Savings"];
  const groups: CategoryGroupSummary[] = categories.map((category) => {
    const total = roundToCent(
      categorizedExpenses
        .filter((item) => item.category === category)
        .reduce((sum, item) => sum + item.monthlyAmount, 0)
    );
    const percentOfIncome =
      totalMonthlyIncome > 0
        ? roundPercent((total / totalMonthlyIncome) * 100)
        : 0;
    return {
      category,
      total,
      percentOfIncome,
      guidelinePercent: GUIDELINE_PERCENT[category],
    };
  });

  return {
    totalMonthlyIncome,
    totalMonthlyExpenses,
    netBalance,
    groups,
  };
}

export function buildRecheckComparison(
  previousNet: number,
  currentNet: number
): string {
  const prev = roundToCent(previousNet);
  const curr = roundToCent(currentNet);

  if (prev === curr) {
    if (curr < 0) {
      return `Your monthly shortfall stayed the same at ${formatCurrency(curr)}.`;
    }
    return `Your monthly surplus stayed the same at ${formatCurrency(curr)}.`;
  }

  if (prev < 0 && curr >= 0) {
    return `Your shortfall went from ${formatCurrency(prev)} to a ${formatCurrency(curr)} surplus.`;
  }

  if (prev >= 0 && curr < 0) {
    return `Your surplus went from ${formatCurrency(prev)} to a ${formatCurrency(curr)} shortfall.`;
  }

  if (prev < 0 && curr < 0) {
    return `Your shortfall went from ${formatCurrency(prev)} to ${formatCurrency(curr)}.`;
  }

  return `Your surplus went from ${formatCurrency(prev)} to ${formatCurrency(curr)}.`;
}
