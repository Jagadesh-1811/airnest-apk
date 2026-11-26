import React, { useMemo } from "react";
import { Check, Info, RotateCcw } from "lucide-react";
import { IMPACT_ACTIONS, simulateImpact } from "../lib/airEngine";
import { ImpactActionId, UserProfile } from "../types/airnest";

interface ImpactTabProps {
  profile: UserProfile;
  selectedActions: ImpactActionId[];
  onToggleAction: (id: ImpactActionId) => void;
  onResetActions: () => void;
}

export const ImpactTab: React.FC<ImpactTabProps> = ({
  profile,
  selectedActions,
  onToggleAction,
  onResetActions,
}) => {
  const sim = useMemo(
    () => simulateImpact(profile, selectedActions),
    [profile, selectedActions]
  );

  const afterBarPct =
    sim.baselinePm25 > 0
      ? Math.max(4, Math.round((sim.simulatedPm25 / sim.baselinePm25) * 100))
      : 100;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Toggles Column */}
        <section className="lg:col-span-6 mini-surface rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Clean-Air Choice Simulator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Toggle habits below to see compounding PM2.5 and CO₂ impact.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetActions}
              className="min-h-[38px] px-3 py-1.5 rounded-xl mini-inset text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-sky-500/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="space-y-2.5">
            {IMPACT_ACTIONS.map((action) => {
              const active = selectedActions.includes(action.id);
              return (
                <button
                  key={action.id}
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => onToggleAction(action.id)}
                  className={`w-full min-h-[56px] text-left rounded-2xl p-4 transition-all cursor-pointer flex items-start gap-3.5 ${
                    active
                      ? "bg-sky-600/10 dark:bg-sky-400/12 border border-sky-500/50 dark:border-sky-400/40"
                      : "mini-inset hover:bg-sky-500/5"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      active
                        ? "bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950"
                        : "border border-slate-400/60 dark:border-slate-600"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {action.label}
                      </span>
                      <span className="text-xs font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                        -{Math.round(action.exposureReductionFactor * 100)}% step
                        {action.co2AvoidedKgPerDay > 0
                          ? ` · ${action.co2AvoidedKgPerDay} kg CO₂/d`
                          : ""}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {action.mechanism}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Output + Transparent Math */}
        <section className="lg:col-span-6 space-y-5">
          <div className="mini-surface rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Simulated Daily Exposure
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Baseline {profile.aqi} AQI · {profile.city}
              </span>
            </div>

            {/* Primary KPI Strip */}
            <div className="grid grid-cols-3 gap-3">
              <div className="mini-inset rounded-2xl p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Est. exposure
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {sim.simulatedPm25}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  µg/m³ (from {sim.baselinePm25})
                </p>
              </div>

              <div className="mini-inset rounded-2xl p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cigarette eq.
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1">
                  {sim.simulatedCigarettes}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  /day (from {sim.baselineCigarettes})
                </p>
              </div>

              <div className="mini-inset rounded-2xl p-3.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  CO₂ avoided
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {sim.co2AvoidedKgPerDay}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  kg / day
                </p>
              </div>
            </div>

            {/* Visual Exposure Comparison Bar */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Baseline daily dose
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {sim.baselinePm25} µg/m³ (100%)
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-300/60 dark:bg-slate-700/60 overflow-hidden">
                <div className="h-full w-full rounded-full bg-slate-500/75 dark:bg-slate-400/70" />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  With selected choices
                </span>
                <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-300">
                  {sim.simulatedPm25} µg/m³ (-{sim.totalReductionPercent}%)
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-300/60 dark:bg-slate-700/60 overflow-hidden">
                <div
                  style={{ width: `${afterBarPct}%` }}
                  className="h-full rounded-full bg-sky-500 dark:bg-sky-400 transition-all duration-200"
                />
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200/70 dark:border-slate-700/50">
              Combined effect uses compounding reductions (<span className="font-mono">baseline × ∏(1 − rᵢ)</span>), not simple addition, so total reduction stays realistic below 100%.
            </p>
          </div>

          {/* Transparent Breakdown */}
          <div className="mini-surface rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                How Each Active Figure Was Estimated
              </h3>
            </div>

            {sim.breakdown.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-slate-400 py-2">
                Select one or more choices on the left to inspect its compounding reduction math.
              </p>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-slate-700/50">
                {sim.breakdown.map((step) => (
                  <div key={step.action.id} className="py-3 first:pt-1 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {step.action.shortLabel}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-300">
                        {step.stepBeforePm25} → {step.stepAfterPm25} µg/m³ (-{step.pm25Removed})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.action.formulaNote}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
