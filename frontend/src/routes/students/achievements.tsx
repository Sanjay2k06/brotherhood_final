import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Star, Trophy, CheckCircle2 } from "lucide-react";
import awardImg from "../../images/edu-excellence-award.jpg";
import { useState, useEffect } from "react";
import { API_BASE } from "@/config";
import { getMergedAchievements } from "@/lib/achievementsData";
import { resolveGalleryImageSrc } from "@/lib/galleryData";
import { motion } from "motion/react";

export const Route = createFileRoute("/students/achievements")({
  head: () => ({
    meta: [
      { title: "Results & Achievements — Brotherhood School" },
      {
        name: "description",
        content:
          "Board exam toppers, state rankings, sports trophies, and co-curricular achievements of Brotherhood Matriculation Higher Secondary School.",
      },
    ],
  }),
  component: StudentAchievementsPage,
});

function StudentAchievementsPage() {
  const [boardToppers, setBoardToppers] = useState<any[]>([]);
  const [sportsWins, setSportsWins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const applyMerged = (apiList?: any[]) => {
    const { boardToppers: mergedToppers, sports: mergedSports } = getMergedAchievements(apiList);
    setBoardToppers(
      mergedToppers.map((t) => ({
        id: t.id,
        rank: t.title,
        name: t.name,
        score: t.score || t.reason,
        grade: t.grade,
        stream: t.stream,
        reason: t.score && t.reason && t.reason !== t.score ? t.reason : "",
        image: t.image,
      }))
    );
    setSportsWins(
      mergedSports.map((s) => ({
        id: s.id,
        title: s.name || s.title,
        award: s.award || "Winner",
        category: s.reason || s.title,
        image: s.image,
      }))
    );
  };

  useEffect(() => {
    fetch(`${API_BASE}/student-achievements/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        applyMerged(list);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching achievements:", err);
        applyMerged();
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* 1. Hero Section */}
      <PageHeader
        eyebrow="School Ranks & Trophies"
        title="Results & Achievements"
        subtitle="Celebrating standard-setting board exam outcomes, subject centums, and zonal athletic championships."
      />

      {/* 2. White Background Main Content Section */}
      <main className="bg-white text-[#0a2b18] py-12 sm:py-20 lg:py-24 px-4 sm:px-6 md:px-10 lg:px-16 max-w-7xl mx-auto space-y-14 sm:space-y-20">
        {/* Results Banner & Institutional Record */}
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-14 items-center bg-white border border-[#e2e8f0] rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-8 lg:p-12 shadow-sm">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#0a2b18] font-bold leading-tight">
              A Proud Tradition of <span className="italic text-[#1b4d32]">100% Board Pass Rate</span>
            </h2>

            <div className="space-y-4 text-[#55695d] text-sm sm:text-base leading-relaxed font-light">
              <p>
                Brotherhood Matriculation Higher Secondary School has maintained an unbroken record of a 100% pass rate in the Tamil Nadu State Board Examinations for both Class X and Class XII. Over 85% of our candidates secure distinction marks, entering leading technical, commerce, and medical universities across India.
              </p>
              <p>
                In addition to state board standards, our students regularly achieve premier positions in inter-school science symposiums, fine arts competitions, and district debates.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3 sm:gap-4 text-xs font-semibold">
              <div className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-[#f4f7f5] border border-[#e2e8f0] text-[#1b4d32]">
                <CheckCircle2 className="w-4 h-4 text-[#1b4d32] shrink-0" />
                <span>100% State Board Pass Rate</span>
              </div>
              <div className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-[#f4f7f5] border border-[#e2e8f0] text-[#1b4d32]">
                <Star className="w-4 h-4 text-[#d4af37] shrink-0" />
                <span>Over 85% First Class Distinctions</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative group rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border-2 border-[#d4af37]/30 bg-white">
            <img
              src={awardImg}
              alt="Iconic Edu Excellence Award 2026 — Brotherhood School"
              className="w-full h-[220px] sm:h-[320px] lg:h-[360px] object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 bg-[#0a2b18]/90 text-white text-[11px] sm:text-xs px-3 sm:px-4 py-2 rounded-2xl backdrop-blur-md border border-[#d4af37]/40 text-center font-medium">
              Iconic Edu Excellence Award 2026
            </div>
          </div>
        </section>

        {loading ? (
          <div className="text-center py-20 bg-white">
            <div className="animate-spin rounded-full h-12 w-12 border-2 border-[#d4af37] border-t-transparent mx-auto"></div>
            <p className="text-xs uppercase tracking-widest text-[#d4af37] mt-4 font-semibold">
              Loading Achievements...
            </p>
          </div>
        ) : (
          <>
            {/* Board Examination Toppers Section */}
            <section className="space-y-6 sm:space-y-8 bg-white">
              <div className="text-center max-w-3xl mx-auto space-y-3">
                <div className="inline-flex items-center justify-center gap-3">
                  <div className="w-8 h-[1px] bg-[#d4af37]"></div>
                  <span className="text-[#d4af37] uppercase tracking-[0.2em] text-[11px] font-bold">
                    Scholastic Merit
                  </span>
                  <div className="w-8 h-[1px] bg-[#d4af37]"></div>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#0a2b18] font-bold">
                  School Toppers
                </h2>
                <p className="text-[#6c8274] text-sm sm:text-base font-light">
                  Celebrating top-scoring pupils who have set standard academic milestones in state examinations.
                </p>
              </div>

              {boardToppers.length > 0 ? (
                <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {boardToppers.map((topper, idx) => {
                    const subtitleParts = [topper.grade, topper.stream]
                      .filter(Boolean)
                      .filter((v, i, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === i);

                    return (
                      <motion.div
                        key={topper.id || `${topper.name}-${idx}`}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: (idx % 3) * 0.08 }}
                        className="group bg-white border border-[#e2e8f0] rounded-3xl p-6 sm:p-8 text-center shadow-sm hover:shadow-xl hover:border-[#d4af37]/70 hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden flex flex-col items-center justify-between"
                      >
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1b4d32] via-[#d4af37] to-[#1b4d32] opacity-0 group-hover:opacity-100 transition-opacity"></div>

                        <div className="w-full">
                          <div className="flex justify-center mb-4 sm:mb-5">
                            {topper.image ? (
                              <div className="w-16 h-16 rounded-full border-2 border-[#d4af37]/70 overflow-hidden shadow-md group-hover:scale-110 transition-transform bg-[#f7faf8]">
                                <img
                                  src={resolveGalleryImageSrc(topper.image)}
                                  alt={topper.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0a2b18] to-[#1b4d32] border-2 border-[#d4af37]/60 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                                <Star className="w-6 h-6 text-[#d4af37]" />
                              </div>
                            )}
                          </div>

                          <span className="inline-block px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-widest bg-[#f7faf8] text-[#1b4d32] border border-[#d6ded8] mb-3 break-words max-w-full">
                            {topper.rank}
                          </span>

                          <h3 className="font-serif text-xl sm:text-2xl text-[#0a2b18] font-bold mb-2 group-hover:text-[#1b4d32] transition-colors break-words">
                            {topper.name}
                          </h3>

                          <div className="text-xl sm:text-2xl font-serif font-bold text-[#1b4d32] my-2 break-words">
                            {topper.score}
                          </div>

                          {subtitleParts.length > 0 && (
                            <p className="text-xs font-medium text-[#7a8c80] italic break-words">
                              {subtitleParts.join(" • ")}
                            </p>
                          )}
                        </div>

                        {topper.reason && (
                          <p className="text-xs text-[#6c8274] mt-3 pt-3 border-t border-[#f0f4f1] leading-relaxed line-clamp-3 w-full">
                            {topper.reason}
                          </p>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-white border border-dashed border-[#e2e8f0] rounded-2xl text-sm text-[#7a8c80]">
                  No board exam toppers registered yet.
                </div>
              )}
            </section>

            {/* Sports & Athletic Achievements Section */}
            <section className="space-y-6 sm:space-y-8 bg-white pt-8 border-t border-[#e2e8f0]">
              <div className="text-center max-w-3xl mx-auto space-y-3">
                <div className="inline-flex items-center justify-center gap-3">
                  <div className="w-8 h-[1px] bg-[#d4af37]"></div>
                  <span className="text-[#d4af37] uppercase tracking-[0.2em] text-[11px] font-bold">
                    Athletics & Physical Training
                  </span>
                  <div className="w-8 h-[1px] bg-[#d4af37]"></div>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#0a2b18] font-bold">
                  Sports & Athletic Honors
                </h2>
                <p className="text-[#6c8274] text-sm sm:text-base font-light">
                  Recognizing champions who bring glory to Brotherhood School on track, field, and indoor arenas.
                </p>
              </div>

              {sportsWins.length > 0 ? (
                <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {sportsWins.map((win, idx) => (
                    <motion.div
                      key={win.id || `${win.title}-${idx}`}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: (idx % 3) * 0.08 }}
                      className="group bg-white border border-[#e2e8f0] rounded-3xl p-6 sm:p-8 text-center shadow-sm hover:shadow-xl hover:border-[#d4af37]/70 hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden"
                    >
                      <div className="flex justify-center mb-4 sm:mb-5">
                        {win.image ? (
                          <div className="w-16 h-16 rounded-full border-2 border-[#d4af37]/60 overflow-hidden shadow-sm group-hover:scale-110 transition-all">
                            <img
                              src={resolveGalleryImageSrc(win.image)}
                              alt={win.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-[#f4f7f5] border-2 border-[#d4af37]/40 flex items-center justify-center text-[#1b4d32] shadow-sm group-hover:scale-110 group-hover:border-[#d4af37] transition-all">
                            <Trophy className="w-7 h-7 text-[#d4af37]" />
                          </div>
                        )}
                      </div>

                      <h3 className="font-serif text-lg sm:text-xl text-[#0a2b18] font-bold mb-2 break-words">
                        {win.title}
                      </h3>

                      <div className="text-xs sm:text-sm font-bold text-[#1b4d32] bg-[#f0f6f2] border border-[#d2e2d7] px-3.5 py-1.5 rounded-full inline-block mt-2 mb-3 break-words max-w-full">
                        {win.award}
                      </div>

                      <p className="text-xs text-[#7a8c80] leading-relaxed break-words">
                        {win.category}
                      </p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-white border border-dashed border-[#e2e8f0] rounded-2xl text-sm text-[#7a8c80]">
                  No sports achievements registered yet.
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
