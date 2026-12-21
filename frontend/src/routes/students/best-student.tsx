import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { motion } from "motion/react";
import { Award, Star } from "lucide-react";
import { API_BASE } from "@/config";
import {
  getMergedAchievements,
  inferBestStudentWing,
  groupBestStudentsByStandard,
  AchievementItem,
} from "@/lib/achievementsData";
import { resolveGalleryImageSrc } from "@/lib/galleryData";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }
};

export const Route = createFileRoute("/students/best-student")({
  head: () => ({
    meta: [
      { title: "Best Student Awards — Brotherhood School" },
      { name: "description", content: "Details of student-of-the-month and annual student excellence honors at Brotherhood." },
    ],
  }),
  component: BestStudentPage,
});

function FlipCard({ student, idx, isFlipped, onFlip }: { student: any, idx: number, isFlipped: boolean, onFlip: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.8, delay: idx * 0.1 }}
      className="relative w-full h-[320px] sm:h-[360px] cursor-pointer perspective-[1000px] group"
      onClick={onFlip}
    >
      <motion.div 
        className="w-full h-full relative [transform-style:preserve-3d] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
      >
        {/* Front Side (Light) */}
        <div className="absolute inset-0 [backface-visibility:hidden] bg-white border border-[#f1f6f3] rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 shadow-[0_15px_30px_rgba(10,43,24,0.04)] flex flex-col justify-center items-center text-center group-hover:shadow-[0_20px_40px_rgba(10,43,24,0.1)] transition-shadow">
          {student.image ? (
            <div className="w-16 h-16 rounded-full border-2 border-[#d4af37]/60 overflow-hidden mb-5 shadow-sm">
              <img
                src={resolveGalleryImageSrc(student.image)}
                alt={student.name}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#f7faf8] border border-[#f1f6f3] flex items-center justify-center mb-5 sm:mb-6 relative">
              <div className="absolute inset-0 rounded-full border border-[#d4af37]/30 scale-[1.2]"></div>
              <Star className="h-6 w-6 text-[#d4af37]" fill="currentColor" />
            </div>
          )}
          <h4 className="text-[10px] uppercase tracking-widest text-[#d4af37] font-semibold mb-2 sm:mb-3">{student.title}</h4>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#0a2b18] leading-snug mb-1 break-words">{student.name}</h3>
          <p className="font-serif text-[#718096] italic text-base sm:text-lg">{student.grade}</p>
          {student.score && (
            <span className="mt-2 inline-block px-3 py-0.5 rounded-full bg-[#0a2b18]/5 text-[#1b4d32] text-xs font-bold tracking-wide">
              {student.score}
            </span>
          )}
          
          <div className="absolute bottom-6 sm:bottom-8 left-0 right-0 text-center">
            <span className="text-[11px] uppercase tracking-widest text-[#6c8274] border-b border-[#6c8274]/20 pb-1 group-hover:text-[#1b4d32] group-hover:border-[#1b4d32]/50 transition-colors">Click to view achievement</span>
          </div>
        </div>

        {/* Back Side (Dark) */}
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] bg-[#05140b] rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 flex flex-col justify-center items-center text-center shadow-2xl border border-[#1b4d32]/30 overflow-hidden">
          {/* Subtle Back Glow */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#d4af37] rounded-full blur-[60px] opacity-[0.15] pointer-events-none"></div>
          
          <div className="relative z-10 flex flex-col items-center">
            <Award className="h-8 w-8 text-[#d4af37] mb-6 opacity-80" strokeWidth={1.5} />
            <h4 className="text-xs uppercase tracking-widest text-[#d4af37] font-semibold mb-6 pb-4 border-b border-[#d4af37]/20">Citation of Excellence</h4>
            <p className="text-white/90 font-light leading-relaxed text-[17px] italic">"{student.reason}"</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function BestStudentPage() {
  const [flippedId, setFlippedId] = useState<string | number | null>(null);
  const [wingTab, setWingTab] = useState<"all" | "Primary" | "Secondary">("all");
  const [currentAwardees, setCurrentAwardees] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/student-achievements/`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const results = Array.isArray(data) ? data : (data.results || []);
        const merged = getMergedAchievements(results).bestStudents;
        setCurrentAwardees(merged);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching achievements:", err);
        setCurrentAwardees(getMergedAchievements().bestStudents);
        setLoading(false);
      });
  }, []);

  const primaryStudents = currentAwardees.filter(
    (s) => inferBestStudentWing(s.grade, s.stream) === "Primary"
  );
  const secondaryStudents = currentAwardees.filter(
    (s) => inferBestStudentWing(s.grade, s.stream) === "Secondary"
  );

  const primaryGroups = groupBestStudentsByStandard(primaryStudents);
  const secondaryGroups = groupBestStudentsByStandard(secondaryStudents);

  const renderWingSection = (
    wingTitle: string,
    wingSubtitle: string,
    accentBadgeClass: string,
    groups: { className: string; items: AchievementItem[] }[]
  ) => (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#0a2b18]/10 pb-5">
        <div className="space-y-2">
          <span className={`inline-block text-[11px] uppercase tracking-[0.2em] font-bold px-3.5 py-1 rounded-full border ${accentBadgeClass}`}>
            {wingSubtitle}
          </span>
          <h3 className="font-serif text-3xl sm:text-4xl text-[#0a2b18]">
            {wingTitle}
          </h3>
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest text-[#6c8274]">
          {groups.reduce((acc, g) => acc + g.items.length, 0)} Honorees · {groups.length} Standards
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-12 bg-white/70 border border-dashed border-[#e2e8f0] rounded-[2rem]">
          <p className="text-[#718096] font-light">No Best Student nominations registered in this wing yet.</p>
        </div>
      ) : (
        <div className="space-y-12">
          {groups.map((grp) => (
            <div key={grp.className} className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="px-4 py-1.5 rounded-full bg-[#0a2b18] text-[#d4af37] text-xs font-bold uppercase tracking-widest">
                  {grp.className}
                </span>
                <div className="h-[1px] flex-1 bg-[#0a2b18]/10" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {grp.items.map((student, idx) => {
                  const cardKey = student.id || `${grp.className}-${student.name}-${idx}`;
                  return (
                    <FlipCard
                      key={cardKey}
                      student={student}
                      idx={idx}
                      isFlipped={flippedId === cardKey}
                      onFlip={() => setFlippedId(flippedId === cardKey ? null : cardKey)}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-[#fcfdfc] text-[#2d3748] font-sans selection:bg-[#0a2b18] selection:text-white">
      <PageHeader
        eyebrow="Student Honors"
        title="Best Student Awards"
        subtitle="Recognising students who display outstanding character, values, and academic progress."
      />

      <section className="py-24 md:py-32 px-6 relative overflow-hidden bg-[#f7faf8]">
        <div className="absolute top-0 right-1/4 w-[800px] h-[800px] bg-white rounded-full blur-[100px] opacity-60 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} 
            className="text-center max-w-2xl mx-auto mb-12 space-y-6"
          >
            <div className="flex items-center justify-center gap-4">
              <div className="w-12 h-[1px] bg-[#1b4d32]"></div>
              <span className="text-[#1b4d32] uppercase tracking-widest text-xs font-semibold">Excellence</span>
              <div className="w-12 h-[1px] bg-[#1b4d32]"></div>
            </div>
            <h2 className="font-serif text-4xl md:text-5xl text-[#0a2b18]">
              Monthly Student <span className="italic text-[#1b4d32]">Honors</span>
            </h2>
            <p className="text-[#6c8274] font-light text-base sm:text-lg">
              Organized by Primary and Secondary Wings across each class and section.
            </p>
          </motion.div>

          {/* Wing Switcher Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-16">
            {[
              { id: "all", label: `All Wings (${currentAwardees.length})` },
              { id: "Primary", label: `Primary Wing (${primaryStudents.length})` },
              { id: "Secondary", label: `Secondary Wing (${secondaryStudents.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWingTab(tab.id as any)}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  wingTab === tab.id
                    ? "bg-[#0a2b18] text-[#d4af37] shadow-md"
                    : "bg-white text-[#1b4d32] border border-[#0a2b18]/15 hover:border-[#d4af37]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Interactive Class & Section Grouped Flip Cards */}
          {loading ? (
            <div className="text-center py-16">
              <div className="w-10 h-10 border-2 border-[#e2e8f0] border-t-[#d4af37] rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-[#718096] mt-4 uppercase tracking-widest font-semibold font-sans">Loading Honorees...</p>
            </div>
          ) : (
            <div className="space-y-20">
              {(wingTab === "all" || wingTab === "Primary") &&
                renderWingSection(
                  "Primary Wing Best Students",
                  "Pre-KG to Std V",
                  "bg-emerald-50 text-emerald-800 border-emerald-200",
                  primaryGroups
                )}

              {(wingTab === "all" || wingTab === "Secondary") &&
                renderWingSection(
                  "Secondary Wing Best Students",
                  "Classes VI to XII",
                  "bg-[#0a2b18]/5 text-[#0a2b18] border-[#0a2b18]/20",
                  secondaryGroups
                )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
