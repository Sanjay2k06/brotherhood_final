import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion, useInView } from "motion/react";
import { ArrowRight, Award, BookOpen, Megaphone, ShieldCheck, Sparkles } from "lucide-react";
import { API_BASE } from "@/config";

interface AnnouncementNotice {
  id: string;
  title: string;
  message: string;
  priority?: string;
}

const DEFAULT_NOTICES: AnnouncementNotice[] = [
  {
    id: "default-1",
    title: "Admissions Open 2026–2027",
    message: "Applications invited for Pre-KG to Class XI across Science, Commerce, and Computer Science streams.",
    priority: "High",
  },
  {
    id: "default-2",
    title: "100% State Board Results",
    message: "Congratulations to Class X & Class XII scholars for securing 100% pass rate with 85%+ distinctions.",
    priority: "High",
  },
  {
    id: "default-3",
    title: "STEM & Robotics Labs",
    message: "Hands-on coding, language, and mathematics laboratory sessions active for all middle and senior wings.",
    priority: "Medium",
  },
];

function AnimatedStatValue({
  target,
  suffix = "",
  prefix = "",
  staticText,
}: {
  target?: number;
  suffix?: string;
  prefix?: string;
  staticText?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [displayValue, setDisplayValue] = useState(target !== undefined ? 0 : 0);

  useEffect(() => {
    if (!inView || target === undefined) return;
    let frameId: number;
    const duration = 1200;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {staticText ? staticText : `${prefix}${inView ? displayValue : 0}${suffix}`}
    </span>
  );
}

export function NoticeAndMilestonesBar() {
  const { data: announcementsData } = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/announcements/`);
      return res.ok ? res.json() : [];
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const notices = useMemo<AnnouncementNotice[]>(() => {
    const list = Array.isArray(announcementsData) ? announcementsData : announcementsData?.results || [];
    const active = list.filter((a: any) => !a.status || a.status === "Active");
    if (active.length === 0) return DEFAULT_NOTICES;
    return active.map((a: any, i: number) => ({
      id: String(a.id || i),
      title: a.title || "Notice",
      message: a.message || "",
      priority: a.priority || "Medium",
    }));
  }, [announcementsData]);

  const milestones = [
    {
      icon: ShieldCheck,
      value: <AnimatedStatValue target={1991} />,
      label: "Year Established",
      sub: "Three+ Decades of Heritage",
    },
    {
      icon: Award,
      value: <AnimatedStatValue target={100} suffix="%" />,
      label: "Board Pass Rate",
      sub: "Class X & Class XII",
    },
    {
      icon: Sparkles,
      value: <AnimatedStatValue target={85} suffix="%+" />,
      label: "Distinction Scholars",
      sub: "State Board Outcomes",
    },
    {
      icon: BookOpen,
      value: <AnimatedStatValue staticText="Pre-KG – XII" />,
      label: "Co-Ed Learning",
      sub: "Holistic Academic Pathway",
    },
  ];

  return (
    <section className="relative z-20 bg-[#05140b] border-y border-[#d4af37]/20">
      {/* 1. Live Notice Board Marquee Strip */}
      <div className="border-b border-white/10 bg-[#071c10]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 sm:gap-4">
          <div className="inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#b58c2a] text-[#05140b] text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-sm">
            <Megaphone className="h-3.5 w-3.5 animate-pulse" />
            <span>Notice Board</span>
          </div>

          <div className="flex-1 overflow-hidden marquee-pause-hover relative">
            <div className="flex w-max animate-marquee-seamless">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center gap-8 sm:gap-12 pr-8 sm:pr-12">
                  {notices.map((notice) => (
                    <span
                      key={`${dupIdx}-${notice.id}`}
                      className="inline-flex items-center gap-2 text-xs sm:text-sm text-white/90 whitespace-nowrap"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37] shrink-0" />
                      <strong className="text-[#d4af37] font-semibold">{notice.title}:</strong>
                      <span className="text-white/80 font-light">{notice.message}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/events"
            className="hidden md:inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#d4af37] hover:text-white transition-colors"
          >
            <span>Calendar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Animated School Milestones Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {milestones.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: idx * 0.08 }}
              className="group relative rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-[#d4af37]/40 p-4 sm:p-6 transition-all duration-300 overflow-hidden"
            >
              <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-[#d4af37]/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/30 flex items-center justify-center text-[#d4af37] group-hover:scale-110 transition-transform duration-300">
                  <item.icon className="w-4 h-4" />
                </div>
              </div>
              <div className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-white tracking-tight">
                {item.value}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#d4af37] mt-1">
                {item.label}
              </div>
              <div className="text-[11px] sm:text-xs text-white/55 mt-0.5 font-light">
                {item.sub}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
