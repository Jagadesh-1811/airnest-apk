import { useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install AirNest app"
        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1E466B] text-[#FAFAFA] hover:bg-[#163654] dark:bg-[#67BAF4] dark:text-[#0D0D0D] dark:hover:bg-[#8bcbf7] text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="sm:hidden">Install</span>
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0D]/55 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl mini-surface p-5 shadow-xl text-[#0D0D0D] dark:text-[#FAFAFA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#1E466B]/10 dark:bg-[#67BAF4]/15 flex items-center justify-center shrink-0">
                  <Smartphone
                    className="w-4 h-4 text-[#1E466B] dark:text-[#67BAF4]"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3
                    id="pwa-install-title"
                    className="font-display text-base font-semibold leading-tight"
                  >
                    {isIOS ? "Install on iPhone or iPad" : "Install AirNest App"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Runs standalone with offline access
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[36px] min-w-[36px] rounded-lg mini-inset flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#67BAF4]/15 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#1E466B] dark:text-[#67BAF4] mt-0.5">
                    01
                  </span>
                  <span>
                    Tap the{" "}
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Share className="w-3.5 h-3.5" aria-hidden="true" />
                      Share
                    </span>{" "}
                    button in your Safari toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#1E466B] dark:text-[#67BAF4] mt-0.5">
                    02
                  </span>
                  <span>
                    Scroll down and tap{" "}
                    <strong className="font-semibold">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                <p>
                  Open AirNest in a standalone browser tab (outside embedded
                  previews) to install it directly on your device:
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <li>
                    <strong className="font-semibold text-[#0D0D0D] dark:text-[#FAFAFA]">
                      Android / Chrome:
                    </strong>{" "}
                    Tap browser menu → <em>Install app</em> or <em>Add to Home screen</em>.
                  </li>
                  <li>
                    <strong className="font-semibold text-[#0D0D0D] dark:text-[#FAFAFA]">
                      Desktop Chrome / Edge:
                    </strong>{" "}
                    Click the install icon in the right side of the address bar.
                  </li>
                  <li>
                    <strong className="font-semibold text-[#0D0D0D] dark:text-[#FAFAFA]">
                      iOS / macOS Safari:
                    </strong>{" "}
                    Share → <em>Add to Home Screen</em> or <em>Add to Dock</em>.
                  </li>
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[42px] rounded-xl bg-[#1E466B] text-[#FAFAFA] hover:bg-[#163654] dark:bg-[#67BAF4] dark:text-[#0D0D0D] dark:hover:bg-[#8bcbf7] text-xs font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
