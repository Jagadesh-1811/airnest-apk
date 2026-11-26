import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Globe, RotateCw, Send, Trash2 } from "lucide-react";
import { AirNestLogo } from "./AirNestLogo";
import { aqiToPm25, getAqiLevelInfo } from "../lib/airEngine";
import { AiLanguage, ChatMessage, UserProfile } from "../types/airnest";

interface AskAiTabProps {
  profile: UserProfile;
  messages: ChatMessage[];
  onChangeMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  language: AiLanguage;
  onChangeLanguage: (lang: AiLanguage) => void;
}

const LANGUAGES: AiLanguage[] = [
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Bengali",
  "Marathi",
];

const QUICK_QUESTIONS = [
  {
    label: "Toddler outdoors?",
    prompt:
      "Can I take my toddler outdoors today, and if so, when and for how long?",
  },
  {
    label: "Cheapest bedroom air cleaning",
    prompt:
      "What is the cheapest practical way to clean the air in one bedroom tonight?",
  },
  {
    label: "Which mask to buy",
    prompt:
      "Which mask should our family buy for winter smog and how do we check the fit?",
  },
  {
    label: "Explaining smog to kids",
    prompt:
      "How can I calmly explain winter smog and why we wear masks to a young child?",
  },
];

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedReply(text: string): React.ReactNode {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (/^#{1,3}\s+/.test(trimmed)) {
          const headingText = trimmed.replace(/^#{1,3}\s+/, "");
          return (
            <p
              key={idx}
              className="font-semibold text-slate-900 dark:text-white pt-1"
            >
              {renderInlineBold(headingText)}
            </p>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span
                aria-hidden="true"
                className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-600 dark:bg-sky-400 shrink-0"
              />
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          );
        }
        const numberedMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 mt-0.5 shrink-0 tabular-nums">
                {numberedMatch[1]}
              </span>
              <span>{renderInlineBold(numberedMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

export const AskAiTab: React.FC<AskAiTabProps> = ({
  profile,
  messages,
  onChangeMessages,
  language,
  onChangeLanguage,
}) => {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const pm25 = aqiToPm25(profile.aqi);
  const level = getAqiLevelInfo(profile.aqi);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const sendQuestion = async (questionText: string, isRetry = false) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    setErrorMsg(null);
    setFailedPrompt(null);

    const recentHistory = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: trimmed,
        language,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      onChangeMessages((prev) => [...prev, userMsg]);
      setInput("");
    }

    setLoading(true);
    setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 30);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question: trimmed,
          language,
          history: recentHistory,
          context: {
            city: profile.city,
            aqi: profile.aqi,
            pm25,
            levelLabel: level.label,
            homeType:
              profile.homeType === "apartment"
                ? "Apartment"
                : "Independent house",
            commute: profile.commute,
            household: profile.household,
          },
        }),
      });

      const rawText = await response.text();
      let data: { answer?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { answer?: string; error?: string };
      } catch {
        throw new Error(
          response.ok
            ? "Received an unexpected response format from the server."
            : `Server returned status ${response.status}. Please try again.`
        );
      }

      if (!response.ok || typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error(
          data.error || "Unable to get a response from Gemini right now."
        );
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.answer.trim(),
        language,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      onChangeMessages((prev) => [...prev, aiMsg]);
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        setErrorMsg(
          "The request timed out or was cancelled. Please try asking again."
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Something went wrong reaching Gemini."
        );
      }
      setFailedPrompt(trimmed);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    setLoading(false);
    onChangeMessages([]);
    setErrorMsg(null);
    setFailedPrompt(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: Context + Language + Quick Questions */}
      <aside className="lg:col-span-4 space-y-5">
        <section className="mini-surface rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Ask AirNest
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Practical, low-cost-first advice powered by Gemini using your current city, AQI, home, and household context.
            </p>
          </div>

          {/* Active Context Summary (unboxed metadata) */}
          <div className="mini-inset rounded-2xl p-3.5 space-y-1">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
              Context sent automatically
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {profile.city || "Local Area"} · AQI {profile.aqi} ({level.label}) ·{" "}
              {profile.homeType === "apartment" ? "Apartment" : "Independent"} ·{" "}
              {profile.commute.replace("-", " ")}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adults {profile.household.adults} · Kids {profile.household.kids} · Elders{" "}
              {profile.household.elders} · Asthma {profile.household.asthmaSensitive}
            </p>
          </div>

          {/* Language Selector */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>Reply language</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeLanguage(lang)}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === lang
                      ? "bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950"
                      : "mini-inset text-slate-700 dark:text-slate-300 hover:bg-sky-500/10"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Questions */}
        <section className="mini-surface rounded-3xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Quick Questions
          </h3>
          <div className="space-y-2">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={loading}
                onClick={() => void sendQuestion(q.prompt)}
                className="w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-xl mini-inset text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-sky-500/10 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {q.label}
              </button>
            ))}
          </div>
        </section>
      </aside>

      {/* Right Main Chat Area */}
      <section className="lg:col-span-8 mini-surface rounded-3xl p-5 sm:p-6 flex flex-col min-h-[480px] max-h-[680px]">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-700/50">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Clean-Air Advisor ({language})
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Explains cause &amp; effect · No medical diagnosis
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="min-h-[38px] px-3 rounded-xl mini-inset text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        {/* Message List */}
        <div
          className="flex-1 overflow-y-auto py-4 space-y-4 pr-1"
          aria-live="polite"
        >
          {messages.length === 0 && !loading && (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4">
              <p className="text-base font-medium text-slate-800 dark:text-slate-200">
                Ask anything about handling today&apos;s {profile.aqi} AQI in{" "}
                {profile.city || "your area"}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed">
                Pick a quick question on the left or type your own below. Every reply includes the &ldquo;why&rdquo; and expected impact in {language}.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950 whitespace-pre-line"
                    : "mini-inset text-slate-800 dark:text-slate-100"
                }`}
              >
                {msg.role === "user"
                  ? msg.text
                  : renderFormattedReply(msg.text)}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 px-1">
                {msg.role === "user" ? "You" : "AirNest"} · {msg.language} ·{" "}
                {msg.timestamp}
              </span>
            </div>
          ))}

          {loading && (
            <div className="flex items-start" role="status">
              <div className="mini-inset rounded-2xl px-4 py-3 text-sm text-slate-600 dark:text-slate-300 inline-flex items-center gap-3">
                <AirNestLogo size={22} animated />
                <span>Thinking through local exposure &amp; low-cost options...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl p-4 bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
              {failedPrompt && !loading && (
                <button
                  type="button"
                  onClick={() => void sendQuestion(failedPrompt, true)}
                  className="min-h-[36px] px-3 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-900 dark:text-rose-100 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="pt-3 border-t border-slate-200/70 dark:border-slate-700/50 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder={`Ask in ${language} (e.g. Safe time to air out kitchen?)`}
            aria-label="Ask AirNest a question"
            className="flex-1 min-h-[44px] px-4 rounded-xl mini-inset text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-medium text-sm inline-flex items-center gap-2 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <AirNestLogo size={16} animated />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{loading ? "Thinking" : "Ask"}</span>
          </button>
        </form>
      </section>
    </div>
  );
};
