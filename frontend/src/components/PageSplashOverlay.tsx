import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getRouteSplashMeta } from "@/lib/routeSplashMeta";
import crestLogo from "../images/brotherhoodtitle.jpg";

interface PageSplashOverlayProps {
  pathname: string;
  onVisibilityChange?: (visible: boolean) => void;
}

export function PageSplashOverlay({ pathname, onVisibilityChange }: PageSplashOverlayProps) {
  const [visible, setVisible] = useState(() => !pathname.startsWith("/admin"));
  const [meta, setMeta] = useState(() => getRouteSplashMeta(pathname));

  useEffect(() => {
    onVisibilityChange?.(visible);
  }, [visible, onVisibilityChange]);

  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      setVisible(false);
      return;
    }

    setMeta(getRouteSplashMeta(pathname));
    setVisible(true);

    // Refresh fallback title once head() metadata settles, and ensure page rests at top Hero
    const rafId = requestAnimationFrame(() => {
      setMeta(getRouteSplashMeta(pathname));
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    });

    const isInitialMount = pathname === "/";
    const hideTimer = window.setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      setVisible(false);
    }, isInitialMount ? 650 : 420);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(hideTimer);
    };
  }, [pathname]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVisible(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible]);

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key={pathname}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#05140b] px-6 text-center cursor-pointer select-none overflow-hidden"
        >
          {/* Ambient radial glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.16)_0%,rgba(27,77,50,0.22)_38%,transparent_72%)] pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:28px_28px] opacity-[0.07] pointer-events-none" />

          <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center space-y-5 sm:space-y-6">
            {/* School Crest */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#d4af37]/70 shadow-[0_0_32px_rgba(212,175,55,0.35)] animate-splash-blink">
              <img
                src={crestLogo}
                alt="Brotherhood School Crest"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Eyebrow with blinking beacon */}
            <div className="inline-flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-[#d4af37] animate-splash-blink" />
              <span className="text-[#d4af37] text-xs sm:text-sm uppercase tracking-[0.28em] font-semibold">
                {meta.eyebrow}
              </span>
              <span className="w-2 h-2 rounded-full bg-[#d4af37] animate-splash-blink" />
            </div>

            {/* Page Title with Blink Animation */}
            <h2 className="font-serif italic text-4xl sm:text-6xl md:text-7xl lg:text-[5rem] font-light text-transparent bg-clip-text bg-gradient-to-r from-white via-[#f9e596] to-[#d4af37] leading-[1.08] tracking-tight text-balance animate-splash-blink">
              {meta.title}
            </h2>

            {/* Blinking gold divider */}
            <div className="w-28 sm:w-40 h-[2px] bg-gradient-to-r from-transparent via-[#d4af37] to-transparent animate-splash-blink" />

            <p className="text-[11px] sm:text-xs uppercase tracking-[0.35em] text-white/55 font-medium">
              Brotherhood Matriculation Hr. Sec. School
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
