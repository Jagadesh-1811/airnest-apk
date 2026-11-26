import React, { useMemo, useState } from "react";
import { Calculator, Leaf, ShieldCheck } from "lucide-react";
import {
  calculateCadr,
  INDOOR_HACKS,
  SUSTAINABLE_SWAPS,
} from "../lib/airEngine";

export const HomeTab: React.FC = () => {
  const [unit, setUnit] = useState<"ft" | "m">("ft");
  const [lengthInput, setLengthInput] = useState<number>(14);
  const [widthInput, setWidthInput] = useState<number>(12);
  const [heightInput, setHeightInput] = useState<number>(9);

  const cadr = useMemo(() => {
    const toFt = (v: number) => (unit === "m" ? v * 3.28084 : v);
    return calculateCadr(
      toFt(lengthInput),
      toFt(widthInput),
      toFt(heightInput)
    );
  }, [unit, lengthInput, widthInput, heightInput]);

  const handleUnitToggle = (nextUnit: "ft" | "m") => {
    if (nextUnit === unit) return;
    if (nextUnit === "m") {
      setLengthInput(Number((lengthInput * 0.3048).toFixed(1)));
      setWidthInput(Number((widthInput * 0.3048).toFixed(1)));
      setHeightInput(Number((heightInput * 0.3048).toFixed(1)));
    } else {
      setLengthInput(Math.round(lengthInput * 3.28084));
      setWidthInput(Math.round(widthInput * 3.28084));
      setHeightInput(Math.round(heightInput * 3.28084));
    }
    setUnit(nextUnit);
  };

  return (
    <div className="space-y-8">
      {/* Purifier Sizing Helper + Indoor Air Hacks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Purifier Sizing Helper */}
        <section className="lg:col-span-5 mini-surface rounded-3xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-sky-700 dark:text-sky-300 font-medium">
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                <span>4 Air Changes / Hour</span>
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
                Purifier Sizing Helper
              </h2>
            </div>

            <div className="flex p-1 mini-inset rounded-xl shrink-0">
              {(["ft", "m"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleUnitToggle(u)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    unit === u
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {u === "ft" ? "Feet" : "Meters"}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Enter your clean-air bedroom dimensions to find the minimum Clean Air Delivery Rate (CADR) needed to scrub winter smog 4 times every hour.
          </p>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="room-length"
                className="block text-xs text-slate-600 dark:text-slate-300 mb-1"
              >
                Length ({unit})
              </label>
              <input
                id="room-length"
                type="number"
                min={unit === "ft" ? 5 : 1.5}
                max={unit === "ft" ? 50 : 16}
                step={unit === "m" ? 0.5 : 1}
                value={lengthInput}
                onChange={(e) =>
                  setLengthInput(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full min-h-[44px] px-3 rounded-xl mini-inset text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>
            <div>
              <label
                htmlFor="room-width"
                className="block text-xs text-slate-600 dark:text-slate-300 mb-1"
              >
                Width ({unit})
              </label>
              <input
                id="room-width"
                type="number"
                min={unit === "ft" ? 5 : 1.5}
                max={unit === "ft" ? 50 : 16}
                step={unit === "m" ? 0.5 : 1}
                value={widthInput}
                onChange={(e) =>
                  setWidthInput(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full min-h-[44px] px-3 rounded-xl mini-inset text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>
            <div>
              <label
                htmlFor="room-height"
                className="block text-xs text-slate-600 dark:text-slate-300 mb-1"
              >
                Height ({unit})
              </label>
              <input
                id="room-height"
                type="number"
                min={unit === "ft" ? 7 : 2}
                max={unit === "ft" ? 18 : 6}
                step={unit === "m" ? 0.2 : 1}
                value={heightInput}
                onChange={(e) =>
                  setHeightInput(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full min-h-[44px] px-3 rounded-xl mini-inset text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>
          </div>

          <div className="mini-inset rounded-2xl p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Recommended CADR (4 ACH)
              </span>
              <span className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300">
                {cadr.recommendedCadrM3h} m³/h
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-slate-700/50 tabular-nums">
              <span>Room volume: {cadr.volumeM3} m³</span>
              <span>{cadr.recommendedCadrCfm} CFM</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Low-cost fit:{" "}
              </span>
              {cadr.diyFanUnits === 1
                ? "1 DIY MERV-13 box-fan purifier (~300 m³/h) handles this room well on medium speed."
                : `${cadr.diyFanUnits} DIY MERV-13 box-fan purifiers (or 1 high-CADR unit) recommended for full 4× hourly turnover.`}
            </p>
          </div>
        </section>

        {/* Indoor Air Hacks */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Low-Cost Indoor Air Hacks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Free and low-cost barriers come before buying expensive appliances.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {INDOOR_HACKS.map((hack, idx) => (
              <article
                key={hack.id}
                className="mini-surface rounded-2xl p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    0{idx + 1}. {hack.title}
                  </h3>
                  <span className="text-xs font-medium text-sky-700 dark:text-sky-300">
                    {hack.cost} · {hack.impact}
                  </span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {hack.steps}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200/70 dark:border-slate-700/50">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Why:{" "}
                  </span>
                  {hack.why}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Sustainable Swaps */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs text-sky-700 dark:text-sky-300 font-medium">
              <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Source Prevention</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              Sustainable Winter Swaps
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SUSTAINABLE_SWAPS.map((swap) => (
            <article
              key={swap.id}
              className="mini-surface rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {swap.title}
                  </h3>
                  <ShieldCheck
                    className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Instead of: {swap.replaces}
                </p>
                <p className="text-sm font-medium text-sky-700 dark:text-sky-300 mt-3">
                  {swap.impact}
                </p>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-3 border-t border-slate-200/70 dark:border-slate-700/50">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Why:{" "}
                </span>
                {swap.why}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
