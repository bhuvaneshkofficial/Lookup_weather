import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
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
        aria-label={isInstallable ? 'Install LookUp Weather app' : 'Add LookUp Weather to home screen'}
        className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs font-semibold text-primary bg-gradient-to-b from-white to-[#F4F8FF] hover:from-[#F2F7FF] hover:to-[#E6EFFC] border border-[#C0D2EC] shadow-[0_8px_20px_-10px_rgba(18,58,130,0.2)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
        <span className="sm:hidden">Install</span>
        <span className="hidden sm:inline">Install app</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#081C47]/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-[#CBE0FC] p-6 shadow-[0_24px_56px_-16px_rgba(11,37,89,0.35)] text-on-surface"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#DCEAFF] to-[#EFF6FF] border border-[#C6DCFC] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-[#15429E]" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="ios-install-title" className="font-headline text-base font-bold text-primary">
                    Add to Home Screen
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Use LookUp Weather like an app
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-[#EAF2FF] hover:text-primary transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 flex flex-col gap-3 text-sm text-on-surface">
              <li className="flex items-start gap-3 glass-well rounded-2xl p-3">
                <span className="w-6 h-6 rounded-full sapphire-btn-active text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="leading-snug">
                  Tap the <Share className="inline w-3.5 h-3.5 text-[#1D4ED8] mx-0.5 -mt-0.5" aria-hidden="true" />
                  <strong className="font-semibold text-primary">Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex items-start gap-3 glass-well rounded-2xl p-3">
                <span className="w-6 h-6 rounded-full sapphire-btn-active text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="leading-snug">
                  Scroll down and tap <strong className="font-semibold text-primary">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3 glass-well rounded-2xl p-3">
                <span className="w-6 h-6 rounded-full sapphire-btn-active text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="leading-snug">
                  Tap <strong className="font-semibold text-primary">Add</strong> to launch LookUp Weather full-screen from your phone.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-full sapphire-btn-active text-white text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
