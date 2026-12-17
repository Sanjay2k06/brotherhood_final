import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import heroCampus1 from "../images/hero-campus-1.jpg";
import heroCampus2 from "../images/hero-campus-2.jpg";
import heroCampus3 from "../images/hero-campus-3.jpg";
import heroCampus4 from "../images/hero-campus-4.jpg";

export const HERO_CAMPUS_IMAGES = [
  heroCampus1,
  heroCampus2,
  heroCampus3,
  heroCampus4,
];

interface HeroBackgroundSlideshowProps {
  images?: string[];
  intervalMs?: number;
  imageClassName?: string;
  alt?: string;
}

/**
 * Full-bleed crossfading background slideshow for Hero and PageHeader banners.
 */
export function HeroBackgroundSlideshow({
  images = HERO_CAMPUS_IMAGES,
  intervalMs = 4500,
  imageClassName = "w-full h-full object-cover object-center contrast-105",
  alt = "Brotherhood School Campus",
}: HeroBackgroundSlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    // Asynchronously decode remaining slideshow frames after initial paint
    const preloadTimer = window.setTimeout(() => {
      images.slice(1).forEach((src) => {
        const img = new Image();
        img.src = src;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      });
    }, 1000);

    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, intervalMs);
    return () => {
      window.clearTimeout(preloadTimer);
      window.clearInterval(timer);
    };
  }, [images, intervalMs]);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden">
      <AnimatePresence mode="sync">
        <motion.img
          key={images[currentIndex]}
          src={images[currentIndex]}
          alt={alt}
          decoding="async"
          fetchPriority={currentIndex === 0 ? "high" : "auto"}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className={`absolute inset-0 will-change-[transform,opacity] ${imageClassName}`}
        />
      </AnimatePresence>
    </div>
  );
}
