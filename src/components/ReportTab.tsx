import React, { useMemo, useState } from "react";
import { Check, ClipboardCopy, FileText, Trash2 } from "lucide-react";
import { computeWeeklyReport, generateAdvisory } from "../lib/airEngine";
import {
  AdvisoryAudience,
  HealthLogEntry,
  SymptomLevel,
  UserProfile,
} from "../types/airnest";

interface ReportTabProps {
  profile: UserProfile;
  logs: HealthLogEntry[];
  onAddLog: (entry: HealthLogEntry) => void;
  onDeleteLog: (id: string) => void;
}

const SYMPTOM_OPTIONS: Array<{ id: SymptomLevel; label: string }> = [
  { id: "none", label: "None" },
  { id: "mild", label: "Mild" },
  { id: "moderate", label: "Moderate" },
  { id: "severe", label: "Severe" },
];

export const ReportTab: React.FC<ReportTabProps> = ({
  profile,
  logs,
  onAddLog,
  onDeleteLog,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayIso);
  const [aqiInput, setAqiInput] = useState<number>(profile.aqi);
  const [symptom, setSymptom] = useState<SymptomLevel>("none");
  const [maskWorn, setMaskWorn] = useState<boolean>(true);
  const [note, setNote] = useState("");

  const [audience, setAudience] = useState<AdvisoryAudience>("school");
  const [copied, setCopied] = useState(false);

  const report = useMemo(
    () => computeWeeklyReport(logs, profile.alertLimit),
    [logs, profile.alertLimit]
  );

  const advisory = useMemo(
    () => generateAdvisory(audience, profile),
    [audience, profile]
  );

  const handleSaveCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    onAddLog({
      id: `log-${Date.now()}`,
      date,
      aqi: Math.max(0, Math.min(500, aqiInput)),
      symptom,
      maskWorn,
      note: note.trim(),
    });
    setNote("");
  };

  const handleCopyAdvisory = async () => {
    try {
      await navigator.clipboard.writeText(
        `${advisory.subject}\n\n${advisory.body}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Check-In Form */}
        <section className="lg:col-span-5 mini-surface rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Daily Health Check-In
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Saved on your device only (localStorage) so you can see how symptoms track air quality.
            </p>
          </div>

          <form onSubmit={handleSaveCheckIn} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="log-date"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Date
                </label>
                <input
                  id="log-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl mini-inset text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
              <div>
                <label
                  htmlFor="log-aqi"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Day&apos;s AQI
                </label>
                <input
                  id="log-aqi"
                  type="number"
                  min={0}
                  max={500}
                  value={aqiInput}
                  onChange={(e) => setAqiInput(Number(e.target.value) || 0)}
                  className="w-full min-h-[44px] px-3 rounded-xl mini-inset text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Respiratory or eye symptoms today
              </p>
              <div className="grid grid-cols-4 gap-1.5 p-1 mini-inset rounded-xl">
                {SYMPTOM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSymptom(opt.id)}
                    className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      symptom === opt.id
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Mask worn outdoors?
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 mini-inset rounded-xl">
                {[
                  { val: true, label: "Yes, wore mask" },
                  { val: false, label: "No mask" },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setMaskWorn(opt.val)}
                    className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      maskWorn === opt.val
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="log-note"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Optional note
              </label>
              <input
                id="log-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Dry throat after morning commute"
                className="w-full min-h-[44px] px-3.5 rounded-xl mini-inset text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-medium text-sm transition-colors cursor-pointer"
            >
              Save Check-In Locally
            </button>
          </form>
        </section>

        {/* Weekly Evidence Report */}
        <section className="lg:col-span-7 mini-surface rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Weekly Personal Evidence
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Last {report.count} logged {report.count === 1 ? "day" : "days"} · High-AQI cutoff ≥{" "}
                {profile.alertLimit}
              </p>
            </div>
          </div>

          {report.count === 0 ? (
            <div className="mini-inset rounded-2xl p-6 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No check-ins logged yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
                Save your first daily check-in on the left to compute average AQI, mask days, and how symptoms compare on high-AQI vs. cleaner days.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="mini-inset rounded-2xl p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Average AQI
                  </p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                    {report.avgAqi}
                  </p>
                </div>
                <div className="mini-inset rounded-2xl p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Avg symptoms
                  </p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                    {report.avgSymptomLabel}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {report.avgSymptomScore} / 3.0
                  </p>
                </div>
                <div className="mini-inset rounded-2xl p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mask days
                  </p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1">
                    {report.maskDays}/{report.count}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {report.maskRatePct}% of days
                  </p>
                </div>
                <div className="mini-inset rounded-2xl p-3.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    High-AQI days
                  </p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                    {report.highAqiCount}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    vs {report.cleanerCount} cleaner
                  </p>
                </div>
              </div>

              {/* High-AQI vs Cleaner Days Comparison */}
              <div className="mini-inset rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Symptoms on high-AQI days (≥ {profile.alertLimit})
                  </p>
                  <p className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                    {report.highAqiAvgSymptom !== null
                      ? `${report.highAqiAvgSymptom} / 3.0`
                      : "No high-AQI days logged"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Symptoms on cleaner days (&lt; {profile.alertLimit})
                  </p>
                  <p className="text-lg font-semibold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1">
                    {report.cleanerAvgSymptom !== null
                      ? `${report.cleanerAvgSymptom} / 3.0`
                      : "No cleaner days logged"}
                  </p>
                </div>
              </div>

              {/* Recent Log Entries */}
              <div className="divide-y divide-slate-200/70 dark:divide-slate-700/50 max-h-56 overflow-y-auto">
                {logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        <span className="font-mono tabular-nums">{entry.date}</span> · AQI{" "}
                        <span className="font-mono tabular-nums">{entry.aqi}</span> ·{" "}
                        <span className="capitalize">{entry.symptom}</span> ·{" "}
                        {entry.maskWorn ? "Mask worn" : "No mask"}
                      </p>
                      {entry.note && (
                        <p className="text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {entry.note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteLog(entry.id)}
                      aria-label={`Delete check-in for ${entry.date}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* School / Workplace / Society Advisory Generator */}
      <section className="mini-surface rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-300">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ready-to-Share Notice</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
              School, Workplace &amp; Society Advisory Generator
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex p-1 mini-inset rounded-xl">
              {(
                [
                  { id: "school", label: "School" },
                  { id: "workplace", label: "Workplace" },
                  { id: "society", label: "Apartment Society" },
                ] as Array<{ id: AdvisoryAudience; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAudience(item.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    audience === item.id
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleCopyAdvisory()}
              className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-medium text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied notice</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  <span>Copy notice</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mini-inset rounded-2xl p-5 space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {advisory.subject}
          </p>
          <pre className="text-sm font-sans text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {advisory.body}
          </pre>
        </div>
      </section>
    </div>
  );
};
