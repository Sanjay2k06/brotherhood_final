import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowRight, Award, GraduationCap, Star, Trophy } from "lucide-react";
import { API_BASE } from "@/config";
import { AchievementItem, AchievementType, getMergedAchievements } from "@/lib/achievementsData";
import { resolveGalleryImageSrc } from "@/lib/galleryData";

export function HonorsSpotlightSection() {
  const [activeCategory, setActiveCategory] = useState<AchievementType>("board_topper");
  const [isPaused, setIsPaused] = useState(false);

  const categoryOrder: AchievementType[] = ["board_topper", "best_student", "sports"];

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveCategory((prev) => {
        const idx = categoryOrder.indexOf(prev);
        return categoryOrder[(idx + 1) % categoryOrder.length];
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const { data: achievementsData } = useQuery({
    queryKey: ["student-achievements"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/student-achievements/`);
      return res.ok ? res.json() : [];
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const merged = useMemo(() => {
    const list = Array.isArray(achievementsData) ? achievementsData : achievementsData?.results || [];
    return getMergedAchievements(list);
  }, [achievementsData]);

  const tabs: { id: AchievementType; label: string; icon: typeof GraduationCap }[] = [
    { id: "board_topper", label: "Board Toppers", icon: GraduationCap },
    { id: "best_student", label: "Best Students", icon: Award },
    { id: "sports", label: "Sports Honors", icon: Trophy },
  ];

  const class12BestStudents = merged.bestStudents.filter((item) =>
    /\b(xii|12th|class\s*12)\b/i.test(`${item.grade || ""} ${item.stream || ""}`)
  );

  const activeItems: AchievementItem[] =
    activeCategory === "board_topper"
      ? merged.boardToppers.slice(0, 3)
      : activeCategory === "best_student"
        ? (class12BestStudents.length > 0 ? class12BestStudents : merged.bestStudents).slice(0, 3)
        : merged.sports.slice(0, 3);

  const destinationRoute =
    activeCategory === "best_student" ? "/students/best-student" : "/students/achievements";

  const destinationLabel =
    activeCategory === "best_student"
      ? "View All Best Student Awards"
      : "View All Results & Achievements";

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="cv-auto py-16 sm:py-24 lg:py-28 bg-[#05140b] text-white px-4 sm:px-6 relative overflow-hidden"
    >
      {/* Subtle Ambient Gold & Emerald Glow (GPU-free radial gradients) */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] bg-[radial-gradient(circle_at_center,rgba(27,77,50,0.35)_0%,transparent_68%)] pointer-events-none" />
      <div className="absolute -bottom-32 right-1/4 w-[460px] h-[460px] bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.16)_0%,transparent_68%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10 space-y-12 sm:space-y-16">
        {/* Header + Interactive Animated Category Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="space-y-4 max-w-3xl"
          >
            <div className="inline-flex items-center gap-3">
              <div className="w-10 h-[1px] bg-[#d4af37]" />
              <span className="text-[#d4af37] uppercase tracking-[0.22em] text-sm sm:text-base font-semibold">
                Roll of Honour
              </span>
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white leading-tight">
              Pride of <span className="italic text-[#d4af37]">Brotherhood</span>
            </h2>
            <p className="text-white/75 font-light text-lg sm:text-xl md:text-2xl leading-relaxed">
              Celebrating scholastic toppers, monthly role models, and championship athletes across our campus.
            </p>
          </motion.div>

          {/* Animated Tab Bar */}
          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-2xl sm:rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md w-full lg:w-auto shrink-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`relative justify-center px-3 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-full text-xs sm:text-base md:text-lg font-semibold transition-colors flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap cursor-pointer ${
                    isSelected ? "text-[#05140b]" : "text-white/80 hover:text-white"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="honors-spotlight-tab"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#e6c55a] shadow-[0_0_20px_rgba(212,175,55,0.3)]"
                    />
                  )}
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5 relative z-10 shrink-0" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Open Borderless Honors Showcase (No Card Boxes) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12 pt-8 border-t border-white/15">
          {activeItems.map((item, idx) => {
            const isSports = activeCategory === "sports";
            const isTopper = activeCategory === "board_topper";

            return (
              <motion.div
                key={`${activeCategory}-${item.id || idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="flex flex-col justify-between gap-6 py-2 md:pr-6 md:border-r md:last:border-r-0 border-white/10"
              >
                <div className="space-y-5">
                  <div className="flex items-center gap-4">
                    {item.image ? (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#d4af37]/70 overflow-hidden shrink-0">
                        <img
                          src={resolveGalleryImageSrc(item.image)}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#d4af37]/15 flex items-center justify-center text-[#d4af37] shrink-0">
                        {isSports ? (
                          <Trophy className="w-7 h-7 sm:w-8 sm:h-8" />
                        ) : isTopper ? (
                          <Star className="w-7 h-7 sm:w-8 sm:h-8" />
                        ) : (
                          <Award className="w-7 h-7 sm:w-8 sm:h-8" />
                        )}
                      </div>
                    )}

                    <span className="text-sm sm:text-base md:text-lg font-bold uppercase tracking-widest text-[#d4af37]">
                      #{idx + 1} · {item.title}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="font-serif text-3xl sm:text-4xl lg:text-[2.5rem] text-white font-medium leading-tight break-words">
                      {isSports ? item.name || item.award : item.name}
                    </h3>
                    {((activeCategory === "board_topper" && item.score) || item.grade || item.stream) && (
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        {activeCategory === "board_topper" && item.score && (
                          <span className="text-xl sm:text-2xl font-bold text-[#d4af37]">{item.score}</span>
                        )}
                        {(item.grade || item.stream) && (
                          <span className="text-base sm:text-lg text-white/75">
                            {activeCategory === "board_topper" && item.score ? "• " : ""}
                            {[item.grade, item.stream]
                              .filter(Boolean)
                              .filter((v, i, arr) => arr.indexOf(v) === i)
                              .join(" · ")}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-base sm:text-lg md:text-xl text-white/80 font-light leading-relaxed">
                    {item.reason || item.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-sm sm:text-base text-[#d4af37]/90">
                  <span className="uppercase tracking-widest font-semibold">
                    {isSports ? "Athletic Accolade" : isTopper ? "Scholastic Merit" : "Student Honor"}
                  </span>
                  <Link
                    to={destinationRoute}
                    className="inline-flex items-center gap-1.5 font-semibold text-base sm:text-lg hover:text-white transition-colors"
                  >
                    <span>Details</span>
                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="flex justify-center pt-4">
          <Link
            to={destinationRoute}
            className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white/8 border border-[#d4af37]/40 text-[#d4af37] hover:bg-[#d4af37] hover:text-[#05140b] transition-all duration-300 text-sm sm:text-base md:text-lg font-semibold uppercase tracking-wider"
          >
            <span>{destinationLabel}</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
