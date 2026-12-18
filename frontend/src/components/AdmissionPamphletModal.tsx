import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { API_BASE } from "@/config";
import {
  AdmissionPamphletConfig,
  extractPamphletConfigFromPages,
} from "@/lib/pamphletData";
import { resolveGalleryImageSrc } from "@/lib/galleryData";

interface AdmissionPamphletModalProps {
  pathname: string;
  splashVisible: boolean;
}

const DISPLAY_DURATION_MS = 18000;

export function AdmissionPamphletModal({
  pathname,
  splashVisible,
}: AdmissionPamphletModalProps) {
  const [config, setConfig] = useState<AdmissionPamphletConfig | null>(null);
  const [open, setOpen] = useState(false);
  const shownForCurrentHomeVisitRef = useRef(false);

  // Fetch latest pamphlet config from backend (falls back to default or local override)
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/pages/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data?.results || [];
        setConfig(extractPamphletConfigFromPages(list));
      })
      .catch(() => {
        if (!active) return;
        setConfig(extractPamphletConfigFromPages());
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  // Reset trigger when navigating away from Home so returning or refreshing Home shows it again
  useEffect(() => {
    if (pathname !== "/") {
      shownForCurrentHomeVisitRef.current = false;
      setOpen(false);
    }
  }, [pathname]);

  // Open only on Home ("/") right after the splash screen finishes
  useEffect(() => {
    if (pathname !== "/") return;
    if (splashVisible) return;
    if (!config || !config.enabled || !config.image) return;
    if (shownForCurrentHomeVisitRef.current) return;

    shownForCurrentHomeVisitRef.current = true;
    setOpen(true);
  }, [pathname, splashVisible, config]);

  // 18-second auto-close timer
  useEffect(() => {
    if (!open) return;

    const closeTimer = window.setTimeout(() => {
      setOpen(false);
    }, DISPLAY_DURATION_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(closeTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!open || !config?.image) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={config.title || "Admission Pamphlet"}
          className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col items-center justify-center max-w-[92vw] max-h-[90vh]"
          >
            {/* Top-right manual close button */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close admission pamphlet"
              title="Close"
              className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 z-20 h-10 w-10 rounded-full bg-[#0a2b18] text-[#d4af37] border-2 border-[#d4af37] shadow-xl flex items-center justify-center hover:bg-[#d4af37] hover:text-[#05140b] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <img
              src={resolveGalleryImageSrc(config.image)}
              alt={config.title || "Brotherhood School Admissions Pamphlet"}
              className="max-w-[90vw] max-h-[85vh] w-auto h-auto object-contain rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.65)] border-2 border-[#d4af37]/50 bg-white"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
