import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { motion } from "motion/react";
import { Award, Star } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }
};

export const Route = createFileRoute("/achievements/best-student")({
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
      className="relative w-full h-[360px] cursor-pointer perspective-[1000px] group"
      onClick={onFlip}
    >
      <motion.div 
        className="w-full h-full relative [transform-style:preserve-3d] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
      >
        {/* Front Side (Light) */}
        <div className="absolute inset-0 [backface-visibility:hidden] bg-white border border-[#f1f6f3] rounded-[2.5rem] p-10 shadow-[0_15px_30px_rgba(10,43,24,0.04)] flex flex-col justify-center items-center text-center group-hover:shadow-[0_20px_40px_rgba(10,43,24,0.1)] transition-shadow">
          <div className="w-16 h-16 rounded-full bg-[#f7faf8] border border-[#f1f6f3] flex items-center justify-center mb-6 relative">
            <div className="absolute inset-0 rounded-full border border-[#d4af37]/30 scale-[1.2]"></div>
            <Star className="h-6 w-6 text-[#d4af37]" fill="currentColor" />
          </div>
          <h4 className="text-[10px] uppercase tracking-widest text-[#d4af37] font-semibold mb-3">{student.title}</h4>
          <h3 className="font-serif text-3xl text-[#0a2b18] leading-snug mb-1">{student.name}</h3>
          <p className="font-serif text-[#718096] italic text-lg">{student.grade}</p>
          
          <div className="absolute bottom-8 left-0 right-0 text-center">
            <span className="text-[11px] uppercase tracking-widest text-[#6c8274] border-b border-[#6c8274]/20 pb-1 group-hover:text-[#1b4d32] group-hover:border-[#1b4d32]/50 transition-colors">Click to view achievement</span>
          </div>
        </div>

        {/* Back Side (Dark) */}
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] bg-[#05140b] rounded-[2.5rem] p-10 flex flex-col justify-center items-center text-center shadow-2xl border border-[#1b4d32]/30 overflow-hidden">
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
  const [flippedIndex, setFlippedIndex] = useState<number | null>(null);

  const currentAwardees = [
    { title: "Student of the Month", name: "Miss Divya S.", grade: "Class X", reason: "Outstanding academic progress and volunteering in Eco Club drives." },
    { title: "Student of the Month", name: "Master Nitin R.", grade: "Class XII", reason: "Exemplary school discipline and leading the Road Safety Patrol squad." },
  ];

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
            className="text-center max-w-2xl mx-auto mb-20 space-y-6"
          >
            <div className="flex items-center justify-center gap-4">
              <div className="w-12 h-[1px] bg-[#1b4d32]"></div>
              <span className="text-[#1b4d32] uppercase tracking-widest text-xs font-semibold">Excellence</span>
              <div className="w-12 h-[1px] bg-[#1b4d32]"></div>
            </div>
            <h2 className="font-serif text-4xl md:text-5xl text-[#0a2b18]">
              Monthly Student <span className="italic text-[#1b4d32]">Honors</span>
            </h2>
          </motion.div>

          {/* Interactive Flip Cards */}
          <div className="grid md:grid-cols-2 gap-8 lg:gap-16 max-w-5xl mx-auto">
            {currentAwardees.map((student, idx) => (
              <FlipCard 
                key={student.name} 
                student={student} 
                idx={idx} 
                isFlipped={flippedIndex === idx}
                onFlip={() => setFlippedIndex(flippedIndex === idx ? null : idx)}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
