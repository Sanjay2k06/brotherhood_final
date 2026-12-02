import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowRight, Award, GraduationCap, Star, Trophy } from "lucide-react";
import SpotlightCard from "@/components/SpotlightCard";
import { API_BASE } from "@/config";
import { AchievementItem, AchievementType, getMergedAchievements } from "@/lib/achievementsData";
import { resolveGalleryImageSrc } from "@/lib/galleryData";

export function HonorsSpotlightSection() {
  const [activeCategory, setActiveCategory] = useState<AchievementType>("board_topper");
  const [merged, setMerged] = useState(() => getMergedAchievements([]));

  useEffect(() => {
    fetch(`${API_BASE}/student-achievements/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setMerged(getMergedAchievements(list));
      })
      .catch(() => {});
  }, []);

  const tabs: { id: AchievementType; label: string; icon: typeof GraduationCap }[] = [
    { id: "board_topper", label: "Board Toppers", icon: GraduationCap },
    { id: "best_student", label: "Best Students", icon: Award },
    { id: "sports", label: "Sports Honors", icon: Trophy },
  ];

  const activeItems: AchievementItem[] =
    activeCategory === "board_topper"
      ? merged.boardToppers.slice(0, 3)
      : activeCategory === "best_student"
        ? merged.bestStudents.slice(0, 3)
        : merged.sports.slice(0, 3);

  const destinationRoute =
    activeCategory === "best_student" ? "/students/best-student" : "/students/achievements";

  const destinationLabel =
    activeCategory === "best_student"
      ? "View All Best Student Awards"
      : "View All Results & Achievements";

  return (
    <section className="py-16 sm:py-24 lg:py-28 bg-[#05140b] text-white px-4 sm:px-6 relative overflow-hidden">
      {/* Subtle Ambient Gold & Emerald Glow */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] bg-[#1b4d32]/25 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 right-1/4 w-[460px] h-[460px] bg-[#d4af37]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10 space-y-10 sm:space-y-12">
        {/* Header + Interactive Animated Category Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="space-y-3 max-w-2xl"
          >
            <div className="inline-flex items-center gap-3">
              <div className="w-8 h-[1px] bg-[#d4af37]" />
              <span className="text-[#d4af37] uppercase tracking-[0.2em] text-xs font-semibold">
                Roll of Honour
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-white leading-tight">
              Pride of <span className="italic text-[#d4af37]">Brotherhood</span>
            </h2>
            <p className="text-white/65 font-light text-sm sm:text-base leading-relaxed">
              Celebrating scholastic toppers, monthly role models, and championship athletes across our campus.
            </p>
          </motion.div>

          {/* Animated Tab Bar */}
          <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-white/[0.05] border border-white/10 backdrop-blur-md self-start lg:self-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                    isSelected ? "text-[#05140b]" : "text-white/75 hover:text-white"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="honors-spotlight-tab"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#e6c55a] shadow-[0_0_20px_rgba(212,175,55,0.3)]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Cursor-Tracking Spotlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {activeItems.map((item, idx) => {
            const isSports = activeCategory === "sports";
            const isTopper = activeCategory === "board_topper";

            return (
              <motion.div
                key={`${activeCategory}-${item.id || idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="h-full"
              >
                <SpotlightCard
                  spotlightColor="rgba(212, 175, 55, 0.22)"
                  className="h-full rounded-3xl border border-white/10 bg-[#0a2b18]/65 backdrop-blur-xl p-6 sm:p-8 flex flex-col justify-between gap-6 hover:border-[#d4af37]/45 transition-colors duration-300"
                >
                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      {item.image ? (
                        <div className="w-12 h-12 rounded-full border-2 border-[#d4af37]/60 overflow-hidden shrink-0 shadow-md">
                          <img
                            src={resolveGalleryImageSrc(item.image)}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-[#d4af37]/15 border border-[#d4af37]/30 flex items-center justify-center text-[#d4af37] shrink-0">
                          {isSports ? (
                            <Trophy className="w-5 h-5" />
                          ) : isTopper ? (
                            <Star className="w-5 h-5" />
                          ) : (
                            <Award className="w-5 h-5" />
                          )}
                        </div>
                      )}

                      <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-white/10 text-[#d4af37] border border-[#d4af37]/25">
                        #{idx + 1} · {item.title}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-serif text-xl sm:text-2xl text-white font-medium leading-snug break-words">
                        {isSports ? item.name || item.award : item.name}
                      </h3>
                      {(item.score || item.grade || item.stream) && (
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          {item.score && (
                            <span className="text-sm font-bold text-[#d4af37]">{item.score}</span>
                          )}
                          {(item.grade || item.stream) && (
                            <span className="text-xs text-white/60">
                              {item.score ? "• " : ""}
                              {[item.grade, item.stream]
                                .filter(Boolean)
                                .filter((v, i, arr) => arr.indexOf(v) === i)
                                .join(" · ")}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-white/70 font-light leading-relaxed line-clamp-3">
                      {item.reason || item.description}
                    </p>
                  </div>

                  <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#d4af37]/80">
                    <span className="uppercase tracking-widest text-[10px] font-semibold">
                      {isSports ? "Athletic Accolade" : isTopper ? "Scholastic Merit" : "Student Honor"}
                    </span>
                    <Link
                      to={destinationRoute}
                      className="inline-flex items-center gap-1 font-semibold hover:text-white transition-colors"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="flex justify-center pt-2">
          <Link
            to={destinationRoute}
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white/8 border border-[#d4af37]/40 text-[#d4af37] hover:bg-[#d4af37] hover:text-[#05140b] transition-all duration-300 text-xs sm:text-sm font-semibold uppercase tracking-wider"
          >
            <span>{destinationLabel}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
