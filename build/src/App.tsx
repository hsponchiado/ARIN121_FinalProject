import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { BudgetResults } from "./components/BudgetResults";
import type {
  BudgetCheckResult,
  CategorizedExpenseItem,
  ChatMessage,
  ExpenseRowInput,
  Frequency,
  IncomeRowInput,
  ValidationErrors,
} from "./types/budget";
import {
  FREQUENCY_OPTIONS,
  buildRecheckComparison,
  calculateBudgetSummary,
  validateBudgetInputs,
} from "./utils/budgetMath";

let nextRowId = 100;
function createId(prefix: string): string {
  nextRowId += 1;
  return `${prefix}-${nextRowId}`;
}

const INITIAL_INCOMES: IncomeRowInput[] = [
  {
    id: "inc-1",
    source: "",
    amount: "",
    frequency: "Monthly",
    monthsInTerm: "4",
  },
];

const INITIAL_EXPENSES: ExpenseRowInput[] = [
  {
    id: "exp-rent",
    expense: "",
    placeholder: "Rent",
    amount: "",
    frequency: "Monthly",
    monthsInTerm: "4",
  },
  {
    id: "exp-groceries",
    expense: "",
    placeholder: "Groceries",
    amount: "",
    frequency: "Monthly",
    monthsInTerm: "4",
  },
  {
    id: "exp-phone",
    expense: "",
    placeholder: "Phone",
    amount: "",
    frequency: "Monthly",
    monthsInTerm: "4",
  },
  {
    id: "exp-transit",
    expense: "",
    placeholder: "Transit",
    amount: "",
    frequency: "Monthly",
    monthsInTerm: "4",
  },
];

const EMPTY_VALIDATION: ValidationErrors = {
  bannerMessage: null,
  incomeAmountErrors: {},
  incomeSourceErrors: {},
  incomeTermErrors: {},
  expenseAmountErrors: {},
  expenseNameErrors: {},
  expenseTermErrors: {},
};

export default function App() {
  const [incomes, setIncomes] = useState<IncomeRowInput[]>(INITIAL_INCOMES);
  const [expenses, setExpenses] = useState<ExpenseRowInput[]>(INITIAL_EXPENSES);
  const [savingsGoal, setSavingsGoal] = useState("");

  const [validationErrors, setValidationErrors] =
    useState<ValidationErrors>(EMPTY_VALIDATION);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const [result, setResult] = useState<BudgetCheckResult | null>(null);
  const [hasPendingEdits, setHasPendingEdits] = useState(false);
  const [recheckHint, setRecheckHint] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const formRef = useRef<HTMLFormElement>(null);

  function markEdited() {
    if (result) {
      setHasPendingEdits(true);
      setRecheckHint(null);
    }
    if (apiError) setApiError(null);
  }

  function clearFieldError(
    group:
      | "incomeAmountErrors"
      | "incomeSourceErrors"
      | "incomeTermErrors"
      | "expenseAmountErrors"
      | "expenseNameErrors"
      | "expenseTermErrors",
    id: string
  ) {
    setValidationErrors((prev) => {
      if (!prev[group][id] && !prev.bannerMessage) return prev;
      const updatedGroup = { ...prev[group] };
      delete updatedGroup[id];
      return {
        ...prev,
        bannerMessage: null,
        [group]: updatedGroup,
      };
    });
  }

  function updateIncomeRow(id: string, patch: Partial<IncomeRowInput>) {
    markEdited();
    setIncomes((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
    if ("amount" in patch) clearFieldError("incomeAmountErrors", id);
    if ("source" in patch) clearFieldError("incomeSourceErrors", id);
    if ("monthsInTerm" in patch || "frequency" in patch) {
      clearFieldError("incomeTermErrors", id);
    }
  }

  function addIncomeRow() {
    markEdited();
    setIncomes((prev) => [
      ...prev,
      {
        id: createId("inc"),
        source: "",
        amount: "",
        frequency: "Monthly",
        monthsInTerm: "4",
      },
    ]);
  }

  function removeIncomeRow(id: string) {
    markEdited();
    setIncomes((prev) => prev.filter((row) => row.id !== id));
    clearFieldError("incomeAmountErrors", id);
    clearFieldError("incomeSourceErrors", id);
    clearFieldError("incomeTermErrors", id);
  }

  function updateExpenseRow(id: string, patch: Partial<ExpenseRowInput>) {
    markEdited();
    setExpenses((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextRow = { ...row, ...patch };
        if (
          "amount" in patch &&
          patch.amount &&
          patch.amount.trim() !== "" &&
          nextRow.expense.trim() === "" &&
          nextRow.placeholder
        ) {
          nextRow.expense = nextRow.placeholder;
        }
        return nextRow;
      })
    );
    if ("amount" in patch) clearFieldError("expenseAmountErrors", id);
    if ("expense" in patch) clearFieldError("expenseNameErrors", id);
    if ("monthsInTerm" in patch || "frequency" in patch) {
      clearFieldError("expenseTermErrors", id);
    }
  }

  function addExpenseRow() {
    markEdited();
    setExpenses((prev) => [
      ...prev,
      {
        id: createId("exp"),
        expense: "",
        placeholder: "e.g. Textbooks or dining out",
        amount: "",
        frequency: "Monthly",
        monthsInTerm: "4",
      },
    ]);
  }

  function removeExpenseRow(id: string) {
    markEdited();
    setExpenses((prev) => prev.filter((row) => row.id !== id));
    clearFieldError("expenseAmountErrors", id);
    clearFieldError("expenseNameErrors", id);
    clearFieldError("expenseTermErrors", id);
  }

  async function runBudgetCheck() {
    setApiError(null);
    setRecheckHint(null);

    const validation = validateBudgetInputs(incomes, expenses);
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    setValidationErrors(EMPTY_VALIDATION);
    setIsChecking(true);

    const preSummary = calculateBudgetSummary(
      validation.normalizedIncomes,
      validation.normalizedExpenses.map((e) => ({ ...e, category: "Needs" }))
    );

    try {
      const response = await fetch("/api/budget-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incomes: validation.normalizedIncomes,
          expenses: validation.normalizedExpenses,
          totalMonthlyIncome: preSummary.totalMonthlyIncome,
          totalMonthlyExpenses: preSummary.totalMonthlyExpenses,
          netBalance: preSummary.netBalance,
          savingsGoal: savingsGoal.trim(),
        }),
      });

      const data = (await response.json()) as {
        categoryById?: Record<string, "Needs" | "Wants" | "Savings">;
        flags?: string[];
        tips?: string[];
        error?: string;
      };

      if (!response.ok || !data.categoryById || !data.tips) {
        throw new Error(
          data.error ||
            "We couldn't check your budget right now. Your inputs are saved—please try again."
        );
      }

      const categorizedExpenses: CategorizedExpenseItem[] =
        validation.normalizedExpenses.map((exp) => ({
          ...exp,
          category: data.categoryById?.[exp.id] ?? "Needs",
        }));

      const finalSummary = calculateBudgetSummary(
        validation.normalizedIncomes,
        categorizedExpenses
      );

      const comparisonNote = result
        ? buildRecheckComparison(result.netBalance, finalSummary.netBalance)
        : null;

      setResult({
        incomes: validation.normalizedIncomes,
        expenses: categorizedExpenses,
        totalMonthlyIncome: finalSummary.totalMonthlyIncome,
        totalMonthlyExpenses: finalSummary.totalMonthlyExpenses,
        netBalance: finalSummary.netBalance,
        groups: finalSummary.groups,
        flags: Array.isArray(data.flags) ? data.flags : [],
        tips: data.tips,
        savingsGoal: savingsGoal.trim(),
        comparisonNote,
      });
      setHasPendingEdits(false);
      setChatMessages([]);

      requestAnimationFrame(() => {
        document
          .getElementById("budget-results")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Something went wrong while checking your budget. Please try again."
      );
    } finally {
      setIsChecking(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runBudgetCheck();
  }

  function handleRecheckButtonClick() {
    if (hasPendingEdits) {
      void runBudgetCheck();
      return;
    }

    setRecheckHint(
      "Edit any income or expense above, then click Re-check my budget or Check my budget."
    );
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Header */}
        <header className="mb-8 sm:mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Student Budget Check-In
          </h1>
          <p className="mt-2 text-base sm:text-lg text-slate-600">
            Your monthly money check-in, built for students.
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            General budgeting guidance, not financial advice.
          </p>
        </header>

        {/* Budget Form */}
        <form
          ref={formRef}
          id="budget-form"
          onSubmit={handleFormSubmit}
          noValidate
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-10"
        >
          {/* Income section */}
          <section aria-labelledby="income-heading">
            <div className="mb-5">
              <h2
                id="income-heading"
                className="text-xl font-semibold text-slate-900"
              >
                Income
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Include your part-time job, OSAP or student aid, scholarships,
                and family support.
              </p>
            </div>

            {incomes.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">
                No income rows added yet. Click &ldquo;+ Add income&rdquo; below
                to add one.
              </p>
            ) : (
              <div className="space-y-4">
                {incomes.map((row, index) => {
                  const sourceError =
                    validationErrors.incomeSourceErrors[row.id];
                  const amountError =
                    validationErrors.incomeAmountErrors[row.id];
                  const termError = validationErrors.incomeTermErrors[row.id];
                  const isPerTerm = row.frequency === "Per term";

                  return (
                    <div
                      key={row.id}
                      className="pb-4 border-b border-slate-200/80 last:border-b-0 last:pb-0"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.05fr)_auto] gap-3 items-start">
                        <div>
                          <label
                            htmlFor={`income-source-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            Source
                          </label>
                          <input
                            id={`income-source-${row.id}`}
                            type="text"
                            value={row.source}
                            onChange={(e) =>
                              updateIncomeRow(row.id, {
                                source: e.target.value,
                              })
                            }
                            placeholder={
                              index === 0
                                ? "e.g. Part-time job"
                                : "e.g. OSAP or bursary"
                            }
                            aria-invalid={Boolean(sourceError)}
                            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                              sourceError
                                ? "border-amber-500 bg-amber-50/40 focus:border-amber-600 focus:ring-amber-500/20"
                                : "border-slate-300 bg-white focus:border-blue-700 focus:ring-blue-700/20"
                            }`}
                          />
                          {sourceError && (
                            <p className="mt-1 text-xs font-medium text-amber-800">
                              {sourceError}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`income-amount-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            Amount ($)
                          </label>
                          <div className="relative">
                            <span
                              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500"
                              aria-hidden="true"
                            >
                              $
                            </span>
                            <input
                              id={`income-amount-${row.id}`}
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              value={row.amount}
                              onChange={(e) =>
                                updateIncomeRow(row.id, {
                                  amount: e.target.value,
                                })
                              }
                              placeholder="0.00"
                              aria-invalid={Boolean(amountError)}
                              className={`w-full rounded-lg border pl-7 pr-3.5 py-2.5 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                                amountError
                                  ? "border-amber-500 bg-amber-50/40 focus:border-amber-600 focus:ring-amber-500/20"
                                  : "border-slate-300 bg-white focus:border-blue-700 focus:ring-blue-700/20"
                              }`}
                            />
                          </div>
                          {amountError && (
                            <p className="mt-1 text-xs font-medium text-amber-800">
                              {amountError}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`income-freq-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            How often
                          </label>
                          <select
                            id={`income-freq-${row.id}`}
                            value={row.frequency}
                            onChange={(e) =>
                              updateIncomeRow(row.id, {
                                frequency: e.target.value as Frequency,
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                          >
                            {FREQUENCY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:pt-6 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeIncomeRow(row.id)}
                            aria-label={`Remove income row ${
                              row.source || index + 1
                            }`}
                            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isPerTerm && (
                        <div className="mt-3 sm:max-w-xs">
                          <label
                            htmlFor={`income-term-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Months in term
                          </label>
                          <input
                            id={`income-term-${row.id}`}
                            type="number"
                            min="1"
                            step="1"
                            value={row.monthsInTerm}
                            onChange={(e) =>
                              updateIncomeRow(row.id, {
                                monthsInTerm: e.target.value,
                              })
                            }
                            aria-invalid={Boolean(termError)}
                            className={`w-36 rounded-lg border px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                              termError
                                ? "border-amber-500 bg-amber-50/40 focus:border-amber-600 focus:ring-amber-500/20"
                                : "border-slate-300 bg-white focus:border-blue-700 focus:ring-blue-700/20"
                            }`}
                          />
                          {termError && (
                            <p className="mt-1 text-xs font-medium text-amber-800">
                              {termError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4">
              <button
                type="button"
                onClick={addIncomeRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add income</span>
              </button>
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Expenses section */}
          <section aria-labelledby="expenses-heading">
            <div className="mb-5">
              <h2
                id="expenses-heading"
                className="text-xl font-semibold text-slate-900"
              >
                Expenses
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Enter your regular costs. Starter rows are included for common
                student expenses—leave any unused ones blank or remove them.
              </p>
            </div>

            {expenses.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">
                No expense rows added yet. Click &ldquo;+ Add expense&rdquo;
                below to add one.
              </p>
            ) : (
              <div className="space-y-4">
                {expenses.map((row, index) => {
                  const nameError = validationErrors.expenseNameErrors[row.id];
                  const amountError =
                    validationErrors.expenseAmountErrors[row.id];
                  const termError = validationErrors.expenseTermErrors[row.id];
                  const isPerTerm = row.frequency === "Per term";

                  return (
                    <div
                      key={row.id}
                      className="pb-4 border-b border-slate-200/80 last:border-b-0 last:pb-0"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.05fr)_auto] gap-3 items-start">
                        <div>
                          <label
                            htmlFor={`expense-name-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            Expense
                          </label>
                          <input
                            id={`expense-name-${row.id}`}
                            type="text"
                            value={row.expense}
                            onChange={(e) =>
                              updateExpenseRow(row.id, {
                                expense: e.target.value,
                              })
                            }
                            placeholder={row.placeholder || "e.g. Dining out"}
                            aria-invalid={Boolean(nameError)}
                            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                              nameError
                                ? "border-amber-500 bg-amber-50/40 focus:border-amber-600 focus:ring-amber-500/20"
                                : "border-slate-300 bg-white focus:border-blue-700 focus:ring-blue-700/20"
                            }`}
                          />
                          {nameError && (
                            <p className="mt-1 text-xs font-medium text-amber-800">
                              {nameError}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`expense-amount-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            Amount ($)
                          </label>
                          <div className="relative">
                            <span
                              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500"
                              aria-hidden="true"
                            >
                              $
                            </span>
                            <input
                              id={`expense-amount-${row.id}`}
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              value={row.amount}
                              onChange={(e) =>
                                updateExpenseRow(row.id, {
                                  amount: e.target.value,
                                })
                              }
                              placeholder="0.00"
                              aria-invalid={Boolean(amountError)}
                              className={`w-full rounded-lg border pl-7 pr-3.5 py-2.5 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                                amountError
                                  ? "border-amber-500 bg-amber-50/40 focus:border-amber-600 focus:ring-amber-500/20"
                                  : "border-slate-300 bg-white focus:border-blue-700 focus:ring-blue-700/20"
                              }`}
                            />
                          </div>
                          {amountError && (
                            <p className="mt-1 text-xs font-medium text-amber-800">
                              {amountError}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`expense-freq-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            How often
                          </label>
                          <select
                            id={`expense-freq-${row.id}`}
                            value={row.frequency}
                            onChange={(e) =>
                              updateExpenseRow(row.id, {
                                frequency: e.target.value as Frequency,
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                          >
                            {FREQUENCY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:pt-6 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeExpenseRow(row.id)}
                            aria-label={`Remove expense row ${
                              row.expense || row.placeholder || index + 1
                            }`}
                            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isPerTerm && (
                        <div className="mt-3 sm:max-w-xs">
                          <label
                            htmlFor={`expense-term-${row.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Months in term
                          </label>
                          <input
                            id={`expense-term-${row.id}`}
                            type="number"
                            min="1"
                            step="1"
                            value={row.monthsInTerm}
                            onChange={(e) =>
                              updateExpenseRow(row.id, {
                                monthsInTerm: e.target.value,
                              })
                            }
                            aria-invalid={Boolean(termError)}
                            className={`w-36 rounded-lg border px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                              termError
                                ? "border-amber-500 bg-amber-50/40 focus:border-amber-600 focus:ring-amber-500/20"
                                : "border-slate-300 bg-white focus:border-blue-700 focus:ring-blue-700/20"
                            }`}
                          />
                          {termError && (
                            <p className="mt-1 text-xs font-medium text-amber-800">
                              {termError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4">
              <button
                type="button"
                onClick={addExpenseRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add expense</span>
              </button>
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Optional savings goal */}
          <section aria-labelledby="savings-goal-label">
            <label
              id="savings-goal-label"
              htmlFor="savings-goal-input"
              className="block text-base font-semibold text-slate-900"
            >
              Savings goal (optional)
            </label>
            <p className="text-sm text-slate-600 mt-1 mb-3">
              Share something you&rsquo;re saving toward so your tips can take
              it into account.
            </p>
            <input
              id="savings-goal-input"
              type="text"
              value={savingsGoal}
              onChange={(e) => {
                markEdited();
                setSavingsGoal(e.target.value);
              }}
              placeholder="e.g. Save $400 for a trip in April"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </section>

          {/* Validation or API error banner */}
          {(validationErrors.bannerMessage || apiError) && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm font-medium text-amber-900"
            >
              {validationErrors.bannerMessage || apiError}
            </div>
          )}

          {/* Main Action */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isChecking}
              className="w-full sm:w-auto min-w-[240px] rounded-lg bg-blue-700 px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              {isChecking ? "Checking your budget..." : "Check my budget"}
            </button>
          </div>
        </form>

        {/* Results area (shown only after checking) */}
        {result && (
          <BudgetResults
            result={result}
            hasPendingEdits={hasPendingEdits}
            isRechecking={isChecking}
            recheckHint={recheckHint}
            onRecheck={handleRecheckButtonClick}
            chatMessages={chatMessages}
            onChatMessagesChange={setChatMessages}
          />
        )}
      </main>
    </div>
  );
}
