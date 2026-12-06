import { AlertTriangle, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import type { BudgetCheckResult, ChatMessage } from "../types/budget";
import { formatCurrency } from "../utils/budgetMath";
import { BudgetBarChart } from "./BudgetBarChart";
import { BudgetChat } from "./BudgetChat";

interface BudgetResultsProps {
  result: BudgetCheckResult;
  hasPendingEdits: boolean;
  isRechecking: boolean;
  recheckHint: string | null;
  onRecheck: () => void;
  chatMessages: ChatMessage[];
  onChatMessagesChange: (messages: ChatMessage[]) => void;
}

function buildBudgetContextString(result: BudgetCheckResult): string {
  const incomeText = result.incomes
    .map(
      (i) =>
        `- ${i.name}: ${formatCurrency(i.originalAmount)} (${i.frequency}${
          i.monthsInTerm ? `, ${i.monthsInTerm} months` : ""
        }) = ${formatCurrency(i.monthlyAmount)}/month`
    )
    .join("\n");

  const expenseText =
    result.expenses.length > 0
      ? result.expenses
          .map(
            (e) =>
              `- ${e.name} [${e.category}]: ${formatCurrency(e.originalAmount)} (${e.frequency}${
                e.monthsInTerm ? `, ${e.monthsInTerm} months` : ""
              }) = ${formatCurrency(e.monthlyAmount)}/month`
          )
          .join("\n")
      : "None entered ($0.00/month)";

  const groupText = result.groups
    .map(
      (g) =>
        `- ${g.category}: ${formatCurrency(g.total)}/month (${g.percentOfIncome.toFixed(1)}% of income; guideline ${g.guidelinePercent}%)`
    )
    .join("\n");

  const balanceText =
    result.netBalance < 0
      ? `Monthly shortfall: ${formatCurrency(result.netBalance)}`
      : `Monthly surplus: ${formatCurrency(result.netBalance)}`;

  return [
    "Income:",
    incomeText,
    `Total monthly income: ${formatCurrency(result.totalMonthlyIncome)}`,
    "",
    "Expenses:",
    expenseText,
    `Total monthly expenses: ${formatCurrency(result.totalMonthlyExpenses)}`,
    "",
    `Balance: ${balanceText}`,
    `Savings goal: ${result.savingsGoal.trim() || "None specified"}`,
    "",
    "Category totals:",
    groupText,
    "",
    `Flags: ${result.flags.join(" | ") || "None"}`,
    `Tips given: ${result.tips.join(" | ")}`,
  ].join("\n");
}

export function BudgetResults({
  result,
  hasPendingEdits,
  isRechecking,
  recheckHint,
  onRecheck,
  chatMessages,
  onChatMessagesChange,
}: BudgetResultsProps) {
  const isShortfall = result.netBalance < 0;
  const budgetContext = buildBudgetContextString(result);

  return (
    <div
      id="budget-results"
      className="mt-12 pt-10 border-t border-slate-200 space-y-8"
    >
      {/* 1. Shortfall or surplus banner */}
      <section aria-live="polite">
        <div
          className={`rounded-xl border p-6 sm:p-8 ${
            isShortfall
              ? "bg-red-50 border-red-200 text-red-950"
              : "bg-emerald-50 border-emerald-200 text-emerald-950"
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`mt-1 shrink-0 ${
                isShortfall ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {isShortfall ? (
                <TrendingDown className="w-7 h-7" aria-hidden="true" />
              ) : (
                <TrendingUp className="w-7 h-7" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2
                className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                  isShortfall ? "text-red-800" : "text-emerald-800"
                }`}
              >
                {isShortfall
                  ? `Monthly shortfall: ${formatCurrency(result.netBalance)}`
                  : `Monthly surplus: ${formatCurrency(result.netBalance)}`}
              </h2>
              <p
                className={`mt-2 text-sm sm:text-base tabular-nums ${
                  isShortfall ? "text-red-900/80" : "text-emerald-900/80"
                }`}
              >
                Monthly income {formatCurrency(result.totalMonthlyIncome)} minus
                monthly expenses {formatCurrency(result.totalMonthlyExpenses)}
              </p>
              {result.comparisonNote && (
                <p
                  className={`mt-2 text-sm font-semibold ${
                    isShortfall ? "text-red-900" : "text-emerald-900"
                  }`}
                >
                  {result.comparisonNote}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Summary table */}
      <section
        aria-labelledby="summary-table-heading"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-200">
          <h3
            id="summary-table-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Monthly budget summary
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Every item converted to a monthly amount, grouped by Needs, Wants,
            and Savings.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Item</th>
                <th className="py-3 px-4">Entered as</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-6 text-right">Monthly amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {result.incomes.map((item) => (
                <tr key={`inc-${item.id}`} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-6 font-medium text-slate-900">
                    {item.name}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                    {formatCurrency(item.originalAmount)} · {item.frequency}
                    {item.monthsInTerm ? ` (${item.monthsInTerm} mo)` : ""}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">Income</td>
                  <td className="py-3.5 px-6 text-right font-medium text-slate-900 tabular-nums">
                    {formatCurrency(item.monthlyAmount)}
                  </td>
                </tr>
              ))}

              <tr className="bg-slate-50/80 font-semibold text-slate-900">
                <td className="py-3 px-6" colSpan={3}>
                  Total monthly income
                </td>
                <td className="py-3 px-6 text-right tabular-nums">
                  {formatCurrency(result.totalMonthlyIncome)}
                </td>
              </tr>

              {result.expenses.length > 0 ? (
                result.expenses.map((item) => (
                  <tr key={`exp-${item.id}`} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                      {formatCurrency(item.originalAmount)} · {item.frequency}
                      {item.monthsInTerm ? ` (${item.monthsInTerm} mo)` : ""}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-6 text-right font-medium text-slate-900 tabular-nums">
                      {formatCurrency(item.monthlyAmount)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="py-4 px-6 text-sm text-slate-500 text-center"
                  >
                    No expenses entered.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50/80 text-sm">
              {result.groups.map((group) => (
                <tr
                  key={group.category}
                  className="border-b border-slate-200/80 last:border-b-0"
                >
                  <td className="py-3 px-6 font-medium text-slate-700" colSpan={2}>
                    {group.category} total
                  </td>
                  <td className="py-3 px-4 text-slate-600 tabular-nums">
                    {group.percentOfIncome.toFixed(1)}% of income
                  </td>
                  <td className="py-3 px-6 text-right font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(group.total)}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-slate-300 font-semibold text-slate-900">
                <td className="py-3.5 px-6" colSpan={2}>
                  Total monthly expenses
                </td>
                <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                  {result.totalMonthlyIncome > 0
                    ? `${((result.totalMonthlyExpenses / result.totalMonthlyIncome) * 100).toFixed(1)}% of income`
                    : "0.0% of income"}
                </td>
                <td className="py-3.5 px-6 text-right tabular-nums">
                  {formatCurrency(result.totalMonthlyExpenses)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* 3. Bar chart */}
      <BudgetBarChart groups={result.groups} />

      {/* 4. Flags box */}
      {result.flags.length > 0 && (
        <section
          aria-labelledby="flags-heading"
          className="bg-amber-50/70 border border-amber-200 rounded-xl p-6 sm:p-7"
        >
          <div className="flex items-center gap-2.5 mb-3">
            <AlertTriangle
              className="w-5 h-5 text-amber-700 shrink-0"
              aria-hidden="true"
            />
            <h3
              id="flags-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Heads up
            </h3>
          </div>
          <ul className="space-y-2.5 text-sm sm:text-base text-slate-800 leading-relaxed">
            {result.flags.map((flag, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-semibold text-amber-800 tabular-nums shrink-0">
                  {idx + 1}.
                </span>
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 5. Three tip cards */}
      <section aria-labelledby="tips-heading">
        <h3
          id="tips-heading"
          className="text-lg font-semibold text-slate-900 mb-4"
        >
          Three tips based on your numbers
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {result.tips.map((tip, idx) => (
            <article
              key={idx}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-semibold text-blue-700 mb-2">
                  Tip 0{idx + 1}
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{tip}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Re-check my budget button */}
      <section className="flex flex-col sm:flex-row sm:items-center gap-4">
        <button
          type="button"
          onClick={onRecheck}
          disabled={isRechecking}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-700 bg-white px-6 py-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>
            {isRechecking
              ? "Re-checking..."
              : hasPendingEdits
                ? "Re-check my budget"
                : "Re-check my budget"}
          </span>
        </button>

        {result.comparisonNote && (
          <p className="text-sm font-medium text-slate-700">
            {result.comparisonNote}
          </p>
        )}

        {!result.comparisonNote && recheckHint && (
          <p className="text-sm text-slate-600">{recheckHint}</p>
        )}
      </section>

      {/* 7. Ask a question box */}
      <BudgetChat
        budgetContext={budgetContext}
        messages={chatMessages}
        onMessagesChange={onChatMessagesChange}
      />
    </div>
  );
}
