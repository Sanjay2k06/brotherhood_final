import { motion } from "motion/react";
import { fadeUp, staggerContainer } from "../lib/motion";
import { HeroBackgroundSlideshow } from "./HeroBackgroundSlideshow";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  backgroundImage?: string;
}

export function PageHeader({ eyebrow, title, subtitle, backgroundImage }: PageHeaderProps) {
  return (
    <section className="relative w-full overflow-hidden bg-[#05140b] pt-16 min-h-[75vh] md:min-h-screen flex items-center">
      {/* Cinematic Background Slideshow */}
      <HeroBackgroundSlideshow
        images={backgroundImage ? [backgroundImage] : undefined}
        imageClassName="w-full h-full object-cover object-center brightness-125 contrast-105"
        alt="Header Background"
      />

      {/* Dramatic Multi-layered Overlays with enhanced brightness */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a2b18]/75 via-[#0a2b18]/40 to-transparent z-10" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#05140b]/80 via-transparent to-transparent z-10 opacity-60" />
      
      {/* Decorative Orbs for Premium feel (GPU-free radial gradients) */}
      <div className="absolute top-0 right-0 w-[300px] sm:w-[520px] h-[300px] sm:h-[520px] bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.22)_0%,transparent_68%)] pointer-events-none z-10"></div>
      <div className="absolute -bottom-20 -left-20 w-[250px] sm:w-[440px] h-[250px] sm:h-[440px] bg-[radial-gradient(circle_at_center,rgba(27,77,50,0.45)_0%,transparent_68%)] pointer-events-none z-10"></div>

      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 w-full py-16 sm:py-24 md:py-32 flex flex-col justify-center h-full">
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="max-w-5xl space-y-5 sm:space-y-7 flex flex-col items-start"
        >
          {eyebrow && (
            <motion.div variants={fadeUp} className="inline-flex items-center gap-3 sm:gap-4">
              <div className="h-[1px] w-6 sm:w-8 bg-[#d4af37]"></div>
              <span className="text-[#d4af37] text-xs sm:text-sm md:text-base uppercase tracking-[0.22em] font-semibold">
                {eyebrow}
              </span>
              <div className="h-[1px] w-6 sm:w-8 bg-[#d4af37]"></div>
            </motion.div>
          )}
          
          <motion.h1 variants={fadeUp} className="font-serif italic text-4xl sm:text-5xl md:text-7xl lg:text-[5.25rem] xl:text-[6rem] font-light text-transparent bg-clip-text bg-gradient-to-r from-white via-[#f9e596] to-[#d4af37] text-balance drop-shadow-[0_6px_28px_rgba(212,175,55,0.25)] leading-[1.08] sm:leading-[1.04] tracking-tight break-words">
            {title}
          </motion.h1>
          
          {subtitle && (
            <motion.div variants={fadeUp} className="border-l-2 border-[#d4af37]/50 pl-4 sm:pl-6 py-1 mt-2">
              <p className="text-[#e2e8f0] text-base sm:text-lg md:text-xl lg:text-2xl font-light leading-relaxed max-w-3xl opacity-95 text-balance">
                {subtitle}
              </p>
            </motion.div>
          )}
        </motion.div>
      </div>
      
      {/* Elegant Scroll Indicator */}
      <motion.div 
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         transition={{ delay: 2.5, duration: 1 }}
         className="absolute bottom-12 left-6 lg:left-12 flex flex-col items-center gap-4 z-20 hidden md:flex"
      >
         <span className="uppercase text-[9px] tracking-[0.4em] text-white/50 -rotate-90 origin-bottom whitespace-nowrap mb-8 font-medium">Scroll</span>
         <div className="w-[1px] h-16 bg-white/10 relative overflow-hidden">
            <motion.div 
              animate={{ y: ["-100%", "200%"] }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-transparent via-white/80 to-transparent"
            />
         </div>
      </motion.div>
    </section>
  );
}