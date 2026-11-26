import { useEffect, useState, type ComponentType } from "react";
import {
  Activity,
  BarChart3,
  ClipboardList,
  Home,
  MessageCircle,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { AskAiTab } from "./components/AskAiTab";
import { CommunityTab } from "./components/CommunityTab";
import { HomeTab } from "./components/HomeTab";
import { ImpactTab } from "./components/ImpactTab";
import { ReportTab } from "./components/ReportTab";
import { TodayTab } from "./components/TodayTab";
import { AirNestLogo } from "./components/AirNestLogo";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { DEFAULT_PROFILE } from "./lib/airEngine";
import {
  AiLanguage,
  AppTab,
  ChatMessage,
  CommunityPledge,
  HealthLogEntry,
  ImpactActionId,
  UserProfile,
} from "./types/airnest";

const PROFILE_STORAGE_KEY = "airnest_profile_v1";
const LOGS_STORAGE_KEY = "airnest_health_log_v1";
const THEME_STORAGE_KEY = "airnest_theme_v1";
const BASELINE_AQI_STORAGE_KEY = "airnest_baseline_aqi_v1";

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  Icon: ComponentType<{ className?: string }>;
}> = [
  { id: "today", label: "Today", Icon: Activity },
  { id: "home", label: "Home", Icon: Home },
  { id: "impact", label: "Impact", Icon: BarChart3 },
  { id: "ask", label: "Ask AI", Icon: MessageCircle },
  { id: "community", label: "Community", Icon: Users },
  { id: "report", label: "Report", Icon: ClipboardList },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("today");
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 550);
    return () => window.clearTimeout(timer);
  }, []);

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {
      // ignore storage errors
    }
    return "light";
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore parse errors
    }
    return DEFAULT_PROFILE;
  });

  const [selectedActions, setSelectedActions] = useState<ImpactActionId[]>([
    "n95_mask",
    "purifier_boxfan",
    "midday_shift",
  ]);

  const [pledges, setPledges] = useState<CommunityPledge[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLanguage, setChatLanguage] = useState<AiLanguage>("English");

  const [healthLogs, setHealthLogs] = useState<HealthLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore parse errors
    }
    return [];
  });

  const [savedBaselineAqi, setSavedBaselineAqi] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(BASELINE_AQI_STORAGE_KEY);
      if (saved !== null) {
        const num = Number(saved);
        if (Number.isFinite(num)) return num;
      }
    } catch {
      // ignore storage errors
    }
    return profile.aqi;
  });

  const [preferBaselineOverLog, setPreferBaselineOverLog] = useState(false);

  const previousAqi = (() => {
    if (!preferBaselineOverLog && healthLogs.length > 0) {
      const latest = [...healthLogs].sort((a, b) =>
        b.date.localeCompare(a.date)
      )[0];
      return {
        aqi: latest.aqi,
        label: `check-in (${latest.date})`,
      };
    }
    return {
      aqi: savedBaselineAqi,
      label: "saved AQI",
    };
  })();

  const handleSaveBaselineAqi = (aqiValue: number) => {
    setSavedBaselineAqi(aqiValue);
    setPreferBaselineOverLog(true);
    try {
      localStorage.setItem(BASELINE_AQI_STORAGE_KEY, String(aqiValue));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(healthLogs));
    } catch {
      // ignore
    }
  }, [healthLogs]);

  const handleToggleAction = (id: ImpactActionId) => {
    setSelectedActions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddLog = (entry: HealthLogEntry) => {
    setPreferBaselineOverLog(false);
    setHealthLogs((prev) => [entry, ...prev]);
  };

  const handleDeleteLog = (id: string) => {
    setHealthLogs((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Brief non-blocking cold-toned loading logo reveal */}
      <div
        aria-hidden={!booting}
        className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#FAFAFA]/92 dark:bg-[#0D0D0D]/94 backdrop-blur-xl transition-opacity duration-300 ${
          booting ? "opacity-100" : "opacity-0"
        }`}
      >
        <AirNestLogo size={54} animated />
        <span className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          AirNest
        </span>
      </div>

      {/* Subtle cold-toned ambient gradients matching Bold Blue / Light Blue palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-36 -left-24 w-[460px] h-[460px] rounded-full bg-[#67BAF4]/22 dark:bg-[#1E466B]/35 blur-3xl" />
        <div className="absolute top-1/3 -right-28 w-[420px] h-[420px] rounded-full bg-[#1E466B]/10 dark:bg-[#67BAF4]/12 blur-3xl" />
      </div>

      {/* Top Navigation Bar (3-zone contract on desktop; clean static header on mobile) */}
      <header className="md:sticky md:top-0 z-30 border-b border-[#1E466B]/15 dark:border-[#67BAF4]/15 bg-[#FAFAFA]/75 dark:bg-[#0D0D0D]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#today"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab("today");
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <AirNestLogo size={26} />
            <span>AirNest</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-sky-600 dark:border-sky-400 text-slate-900 dark:text-white font-semibold"
                      : "border-transparent hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              className="min-h-[40px] px-3 py-1.5 rounded-xl mini-inset text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-sky-500/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === "light" ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                  <span className="hidden sm:inline">Polar dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                  <span className="hidden sm:inline">Frost light</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-10">
        {activeTab === "today" && (
          <TodayTab
            profile={profile}
            onChangeProfile={setProfile}
            previousAqi={previousAqi}
            onSaveBaselineAqi={handleSaveBaselineAqi}
            healthLogs={healthLogs}
            onOpenReport={() => setActiveTab("report")}
          />
        )}
        {activeTab === "home" && <HomeTab />}
        {activeTab === "impact" && (
          <ImpactTab
            profile={profile}
            selectedActions={selectedActions}
            onToggleAction={handleToggleAction}
            onResetActions={() => setSelectedActions([])}
          />
        )}
        {activeTab === "ask" && (
          <AskAiTab
            profile={profile}
            messages={chatMessages}
            onChangeMessages={setChatMessages}
            language={chatLanguage}
            onChangeLanguage={setChatLanguage}
          />
        )}
        {activeTab === "community" && (
          <CommunityTab
            profile={profile}
            selectedActions={selectedActions}
            onToggleAction={handleToggleAction}
            pledges={pledges}
            onAddPledge={(pledge) => setPledges((prev) => [pledge, ...prev])}
          />
        )}
        {activeTab === "report" && (
          <ReportTab
            profile={profile}
            logs={healthLogs}
            onAddLog={handleAddLog}
            onDeleteLog={handleDeleteLog}
          />
        )}
      </main>

      {/* Quiet Footer Disclaimer */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-24 md:pb-8 pt-2">
        <div className="border-t border-slate-300/45 dark:border-slate-800/70 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>
            Impact figures are educational estimates, not medical advice. For health concerns, consult a doctor.
          </p>
          <p className="shrink-0">
            Health log saved locally · Manual AQI entry
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Fixed ergonomic thumb navigation) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#FAFAFA]/88 dark:bg-[#0D0D0D]/90 backdrop-blur-xl border-t border-[#1E466B]/15 dark:border-[#67BAF4]/15"
      >
        <div className="grid grid-cols-6 h-full items-center">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? "text-sky-700 dark:text-sky-300 font-semibold"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] leading-none tracking-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
