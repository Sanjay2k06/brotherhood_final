import { motion } from "motion/react";
import { ArrowDown } from "lucide-react";
import campusImg from "../images/about-campus.jpg";

/**
 * Knockout Landing Showcase rendered right after the Home Hero section
 * exclusively when the user loads or refreshes directly on the Home page ("/").
 */
export function KnockoutLandingSection() {
  const scrollToNext = () => {
    const el = document.getElementById("home-after-knockout");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      aria-label="Brotherhood Knockout Welcome"
      className="relative min-h-[88vh] sm:min-h-screen w-full overflow-hidden bg-[#05140b] flex items-center justify-center border-y border-[#d4af37]/25"
    >
      {/* Underlying full-bleed campus photography visible through knockout mask */}
      <img
        src={campusImg}
        alt="Brotherhood School Campus Backdrop"
        className="absolute inset-0 w-full h-full object-cover object-center scale-105 animate-kenburns opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#05140b]/90 via-[#0a2b18]/70 to-[#05140b]/95" />

      {/* Decorative gold halo */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.18)_0%,transparent_62%)] pointer-events-none" />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-16 sm:py-24 flex flex-col items-center text-center space-y-6 sm:space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="text-[#f9e596] text-[11px] sm:text-xs uppercase tracking-[0.28em] font-semibold">
            Welcome to Brotherhood • Est. 1991
          </span>
        </motion.div>

        {/* True CSS Knockout Display Typography */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="w-full relative py-4 sm:py-8 rounded-3xl sm:rounded-[3rem] bg-[#f7faf8] shadow-[0_30px_90px_-15px_rgba(0,0,0,0.8)] border border-[#d4af37]/40 overflow-hidden"
        >
          {/* Inner knockout surface: crisp white/cream plate where giant text cuts through to the campus photo */}
          <div className="px-3 sm:px-8 py-6 sm:py-10 flex flex-col items-center justify-center">
            <span className="text-[#1b4d32] uppercase tracking-[0.35em] text-[10px] sm:text-xs font-bold mb-2 sm:mb-4">
              Matriculation Higher Secondary School
            </span>
            <h2
              style={{
                backgroundImage: `linear-gradient(135deg, rgba(10,43,24,0.35), rgba(212,175,55,0.22)), url(${campusImg})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
              className="font-serif italic font-bold uppercase tracking-tight leading-[0.9] text-[13vw] sm:text-[10.5vw] md:text-[8.5vw] lg:text-[7.5rem] xl:text-[9rem] bg-clip-text text-transparent select-none drop-shadow-[0_6px_18px_rgba(10,43,24,0.18)]"
            >
              Brotherhood
            </h2>
            <p
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(10,43,24,0.75), rgba(181,140,42,0.85)), url(${campusImg})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
              className="mt-2 sm:mt-4 font-serif italic font-semibold tracking-[0.2em] uppercase text-xl sm:text-3xl md:text-4xl bg-clip-text text-transparent"
            >
              Learn to Shine
            </p>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="max-w-2xl text-[#e2e8f0]/90 text-base sm:text-lg md:text-xl font-light leading-relaxed"
        >
          Character formation through quality education, academic discipline, and holistic excellence in Neelankarai, Chennai.
        </motion.p>

        <motion.button
          type="button"
          onClick={scrollToNext}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#b58c2a] via-[#d4af37] to-[#f9e596] text-[#05140b] font-semibold tracking-wider text-xs sm:text-sm uppercase shadow-[0_0_28px_rgba(212,175,55,0.4)] cursor-pointer"
        >
          <span>Explore Campus</span>
          <ArrowDown className="w-4 h-4 animate-bounce" />
        </motion.button>
      </div>
    </section>
  );
}
