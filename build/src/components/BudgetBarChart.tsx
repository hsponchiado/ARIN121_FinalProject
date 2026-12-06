import type { CategoryGroupSummary } from "../types/budget";
import { formatCurrency } from "../utils/budgetMath";

interface BudgetBarChartProps {
  groups: CategoryGroupSummary[];
}

export function BudgetBarChart({ groups }: BudgetBarChartProps) {
  const maxPercent = Math.max(
    60,
    ...groups.map((g) => Math.max(g.percentOfIncome, g.guidelinePercent))
  );

  return (
    <section
      aria-labelledby="chart-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-6">
        <div>
          <h3
            id="chart-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Your spending vs. 50/30/20 guideline
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Share of your monthly income compared to the 50% Needs / 30% Wants /
            20% Savings guideline (a flexible reference, not a strict rule).
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-medium text-slate-600 shrink-0 pt-1 sm:pt-0">
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span
              className="inline-block w-3 h-3 rounded-sm bg-blue-700"
              aria-hidden="true"
            />
            Your budget
          </span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span
              className="inline-block w-3 h-3 rounded-sm bg-slate-300"
              aria-hidden="true"
            />
            50/30/20 guideline
          </span>
        </div>
      </div>

      <div className="space-y-6">
        {groups.map((group) => {
          const userWidth = Math.min(
            100,
            (group.percentOfIncome / maxPercent) * 100
          );
          const guideWidth = Math.min(
            100,
            (group.guidelinePercent / maxPercent) * 100
          );

          return (
            <div key={group.category} className="space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  {group.category}
                </span>
                <span className="text-slate-600 tabular-nums">
                  {formatCurrency(group.total)}/mo
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <span className="w-24 text-xs text-slate-600 shrink-0">
                    Your budget
                  </span>
                  <div className="flex-1 h-6 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded transition-all duration-300"
                      style={{ width: `${userWidth}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                    {group.percentOfIncome.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="w-24 text-xs text-slate-500 shrink-0">
                    Guideline
                  </span>
                  <div className="flex-1 h-4 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-slate-300 rounded transition-all duration-300"
                      style={{ width: `${guideWidth}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-xs font-medium text-slate-600 tabular-nums shrink-0">
                    {group.guidelinePercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
