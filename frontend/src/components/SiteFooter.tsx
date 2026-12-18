import { Link } from "@tanstack/react-router";
import { MapPin, Phone, Mail, Facebook, Instagram, Youtube } from "lucide-react";
import { motion } from "motion/react";
import logoImg from "../images/brotherhoodtitle.jpg";
import footerBgImg from "../images/footer-bg.jpg";

export function SiteFooter() {
  return (
    <footer className="relative w-full min-h-[460px] lg:min-h-[520px] flex flex-col justify-between bg-white text-[#13261b] overflow-hidden border-t border-[#2d0851]/20">
      {/* Full-Screen Brotherhood Banner Background */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src={footerBgImg}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          style={{ opacity: 0.16 }}
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0.72) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-12 flex-1 items-start">
        <div className="sm:col-span-2 md:col-span-1">
          <div className="flex items-center gap-3 mb-4">
            <img src={logoImg} className="h-12 w-12 object-contain rounded-lg ring-1 ring-[#2d0851]/25 bg-white shadow-sm" alt="Brotherhood School Logo" />
            <div>
              <div className="font-display font-bold text-[#2d0851] text-xl sm:text-2xl leading-tight">Brotherhood</div>
              <div className="text-xs uppercase tracking-widest text-[#8a610c] font-bold">Est. 1991</div>
            </div>
          </div>
          <p className="text-base sm:text-[17px] text-[#172b1f] font-medium leading-relaxed">
            Established in 1991, Brotherhood Matriculation Higher Secondary School is committed to providing quality education that nurtures knowledge, values, leadership, and character while preparing students for a successful future.
          </p>
          <div className="flex gap-3 mt-6">
            <motion.a whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.9 }} className="h-10 w-10 rounded-full bg-[#2d0851]/10 text-[#2d0851] border border-[#2d0851]/25 hover:bg-[#2d0851] hover:text-white grid place-items-center transition-colors duration-300" href="#"><Facebook className="h-4 w-4" /></motion.a>
            <motion.a whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.9 }} className="h-10 w-10 rounded-full bg-[#2d0851]/10 text-[#2d0851] border border-[#2d0851]/25 hover:bg-[#2d0851] hover:text-white grid place-items-center transition-colors duration-300" href="#"><Instagram className="h-4 w-4" /></motion.a>
            <motion.a whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.9 }} className="h-10 w-10 rounded-full bg-[#2d0851]/10 text-[#2d0851] border border-[#2d0851]/25 hover:bg-[#2d0851] hover:text-white grid place-items-center transition-colors duration-300" href="#"><Youtube className="h-4 w-4" /></motion.a>
          </div>
        </div>
        <div>
          <h4 className="text-base sm:text-lg font-bold text-[#2d0851] uppercase tracking-widest mb-4 border-b-2 border-[#8a610c]/50 pb-1.5 inline-block">Quick Links</h4>
          <ul className="space-y-3 text-base font-semibold text-[#13261b]">
            <li><Link to="/" className="hover:text-[#2d0851] transition-colors">Home</Link></li>
            <li><Link to="/about" className="hover:text-[#2d0851] transition-colors">About</Link></li>
            <li><Link to="/academics" className="hover:text-[#2d0851] transition-colors">Academics</Link></li>
            <li><Link to="/about/infrastructure" className="hover:text-[#2d0851] transition-colors">Facilities</Link></li>
            <li><Link to="/admissions" className="hover:text-[#2d0851] transition-colors">Admissions</Link></li>
            <li><Link to="/contact/contact-us" className="hover:text-[#2d0851] transition-colors">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-base sm:text-lg font-bold text-[#2d0851] uppercase tracking-widest mb-4 border-b-2 border-[#8a610c]/50 pb-1.5 inline-block">Campus Life</h4>
          <ul className="space-y-3 text-base font-semibold text-[#13261b]">
            <li><Link to="/teachers" className="hover:text-[#2d0851] transition-colors">Teachers</Link></li>
            <li><Link to="/students/student-leaders" className="hover:text-[#2d0851] transition-colors">Student Leaders</Link></li>
            <li><Link to="/students/achievements" className="hover:text-[#2d0851] transition-colors">Achievements</Link></li>
            <li><Link to="/gallery" className="hover:text-[#2d0851] transition-colors">Photo Gallery</Link></li>
            <li><Link to="/calendar" className="hover:text-[#2d0851] transition-colors">Events &amp; Calendar</Link></li>
            <li><Link to="/association/alumni" className="hover:text-[#2d0851] transition-colors">Alumni</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-base sm:text-lg font-bold text-[#2d0851] uppercase tracking-widest mb-4 border-b-2 border-[#8a610c]/50 pb-1.5 inline-block">Contact</h4>
          <ul className="space-y-3.5 text-base font-semibold text-[#13261b]">
            <li className="flex gap-2.5"><MapPin className="h-5 w-5 text-[#b91c1c] shrink-0 mt-0.5" /> <span className="break-words">2nd Street, Kazura Garden, Neelankarai, Palavakkam, Chennai 600041</span></li>
            <li className="flex gap-2.5"><Phone className="h-5 w-5 text-[#8a610c] shrink-0 mt-0.5" /> <span className="break-words">044-2440133 · 98842 04848</span></li>
            <li className="flex gap-2.5"><Mail className="h-5 w-5 text-[#2d0851] shrink-0 mt-0.5" /> <span className="text-[15px] sm:text-base whitespace-nowrap">info@brotherhoodschool.edu.in</span></li>
          </ul>
        </div>
      </div>
      <div className="relative z-10 border-t border-[#2d0851]/15 bg-white/88">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row justify-between items-center gap-2 text-sm font-semibold text-[#2d0851]/85 text-center md:text-left">
          <p>© {new Date().getFullYear()} Brotherhood Matriculation Higher Secondary School. All rights reserved.</p>
          <p>Designed by School Technology Team</p>
        </div>
      </div>
    </footer>
  );
}