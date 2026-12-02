export interface RouteSplashMeta {
  title: string;
  eyebrow: string;
}

const ROUTE_SPLASH_MAP: Record<string, RouteSplashMeta> = {
  "/": {
    title: "Brotherhood School",
    eyebrow: "Established 1991 • Learn to Shine",
  },
  "/about": {
    title: "About Brotherhood",
    eyebrow: "Introduction & Legacy",
  },
  "/about/about-school": {
    title: "About our School",
    eyebrow: "Introduction & Legacy",
  },
  "/about/correspondent-message": {
    title: "Correspondent's Message",
    eyebrow: "Leadership & Stewardship",
  },
  "/about/infrastructure": {
    title: "Infrastructure",
    eyebrow: "Campus Resources",
  },
  "/about/principal-message": {
    title: "Principal's Message",
    eyebrow: "Leadership & Vision",
  },
  "/about/vision-mission": {
    title: "Vision & Mission",
    eyebrow: "Core Principles",
  },
  "/academics": {
    title: "Academics",
    eyebrow: "Academic Excellence",
  },
  "/academics/admission": {
    title: "Admission Process",
    eyebrow: "Admissions",
  },
  "/academics/courses-offered": {
    title: "Courses Offered",
    eyebrow: "Higher Secondary Streams",
  },
  "/academics/curriculum": {
    title: "Curriculum Details",
    eyebrow: "Academic Structure",
  },
  "/academics/founder-message": {
    title: "Chairman's Message",
    eyebrow: "Founder's Vision",
  },
  "/academics/management-committee": {
    title: "The Managing Committee",
    eyebrow: "Governance",
  },
  "/academics/school-fees": {
    title: "School Fees",
    eyebrow: "Fee Structure",
  },
  "/academics/school-timings": {
    title: "School Timings",
    eyebrow: "Daily Schedule",
  },
  "/achievements": {
    title: "Achievements",
    eyebrow: "Honours & Excellence",
  },
  "/achievements/academic": {
    title: "Academic Achievements",
    eyebrow: "Board Ranks & Centums",
  },
  "/achievements/best-student": {
    title: "Best Student Awards",
    eyebrow: "Character & Excellence",
  },
  "/achievements/sports": {
    title: "Sports Achievements",
    eyebrow: "Athletics & Championships",
  },
  "/admissions": {
    title: "Admissions",
    eyebrow: "Join Brotherhood",
  },
  "/admissions/apply-online": {
    title: "Apply Online",
    eyebrow: "Online Application",
  },
  "/admissions/enquiry-form": {
    title: "Enquiry Form",
    eyebrow: "Admissions Desk",
  },
  "/admissions/process": {
    title: "Admission Process",
    eyebrow: "Step-by-Step Guide",
  },
  "/association": {
    title: "Alumni Association",
    eyebrow: "Brotherhood Community",
  },
  "/association/alumni": {
    title: "Alumni Association",
    eyebrow: "Brotherhood Community",
  },
  "/association/registration": {
    title: "Alumni Registration",
    eyebrow: "Reconnect With Us",
  },
  "/calendar": {
    title: "Academic Calendar",
    eyebrow: "2026–2027 Schedule",
  },
  "/co-curricular": {
    title: "Co-Curricular Activities",
    eyebrow: "Holistic Growth",
  },
  "/co-curricular/choir": {
    title: "School Choir",
    eyebrow: "Musical Training",
  },
  "/co-curricular/eco-club": {
    title: "Eco Club",
    eyebrow: "Sustainability & Nature",
  },
  "/co-curricular/literary-association": {
    title: "Literary Association",
    eyebrow: "Language & Oratory",
  },
  "/co-curricular/rsp": {
    title: "Road Safety Patrol (RSP)",
    eyebrow: "Discipline & Service",
  },
  "/co-curricular/scouts-guides": {
    title: "Scouts & Guides",
    eyebrow: "Be Prepared",
  },
  "/co-curricular/sports": {
    title: "Sports Programs",
    eyebrow: "Physical Education",
  },
  "/contact": {
    title: "Contact Us",
    eyebrow: "Get in Touch",
  },
  "/contact/contact-us": {
    title: "Contact Us",
    eyebrow: "Get in Touch",
  },
  "/contact/location": {
    title: "Campus Location",
    eyebrow: "Neelankarai, Chennai",
  },
  "/events": {
    title: "Academic Calendar",
    eyebrow: "Events & Schedule",
  },
  "/features": {
    title: "Modern Learning Facilities",
    eyebrow: "Campus Features & Labs",
  },
  "/gallery": {
    title: "Event Albums & Folders",
    eyebrow: "Photo Gallery",
  },
  "/gallery/campus": {
    title: "Campus Gallery",
    eyebrow: "Visual Highlights",
  },
  "/gallery/events": {
    title: "Events Gallery",
    eyebrow: "Celebrations & Archives",
  },
  "/gallery/sports": {
    title: "Sports Gallery",
    eyebrow: "Athletics & Meets",
  },
  "/scroll-stack-demo": {
    title: "Pillars of Excellence",
    eyebrow: "Brotherhood Values",
  },
  "/student-life": {
    title: "Student Life",
    eyebrow: "Campus Culture",
  },
  "/student-life/choir": {
    title: "School Choir",
    eyebrow: "Performing Arts",
  },
  "/student-life/eco-club": {
    title: "Eco Club",
    eyebrow: "Environmental Care",
  },
  "/student-life/houses": {
    title: "School Houses",
    eyebrow: "House Tradition",
  },
  "/student-life/literary-association": {
    title: "Literary Association",
    eyebrow: "Public Speaking & Writing",
  },
  "/student-life/rsp": {
    title: "RSP (Road Safety Patrol)",
    eyebrow: "Service & Safety",
  },
  "/student-life/school-uniform": {
    title: "School Uniform",
    eyebrow: "Dress Regulations",
  },
  "/student-life/scouts-guides": {
    title: "Scouts & Guides",
    eyebrow: "Character & Service",
  },
  "/student-life/student-leaders": {
    title: "Student Leadership & Council",
    eyebrow: "Student Governance",
  },
  "/students": {
    title: "Students",
    eyebrow: "Student Portal",
  },
  "/students/achievements": {
    title: "Results & Achievements",
    eyebrow: "Academic & Sports Honours",
  },
  "/students/best-student": {
    title: "Best Student Awards",
    eyebrow: "Character & Progress",
  },
  "/students/houses": {
    title: "School Houses",
    eyebrow: "Co-Curricular Tradition",
  },
  "/students/school-uniform": {
    title: "School Uniform",
    eyebrow: "Dress Code",
  },
  "/students/student-leaders": {
    title: "Student Leadership & Council 2026–2027",
    eyebrow: "Student Governance",
  },
  "/teachers": {
    title: "Our Teaching Faculty",
    eyebrow: "Academic Excellence",
  },
};

export function getRouteSplashMeta(pathname: string): RouteSplashMeta {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/";
  if (ROUTE_SPLASH_MAP[normalized]) {
    return ROUTE_SPLASH_MAP[normalized];
  }

  if (typeof document !== "undefined" && document.title) {
    const cleaned = document.title
      .replace(/\s*[—–-]\s*Brotherhood.*$/i, "")
      .trim();
    if (cleaned) {
      return {
        title: cleaned,
        eyebrow: "Brotherhood Matriculation Hr. Sec. School",
      };
    }
  }

  const lastSegment = normalized.split("/").filter(Boolean).pop() || "Brotherhood School";
  const formatted = lastSegment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    title: formatted,
    eyebrow: "Brotherhood Matriculation Hr. Sec. School",
  };
}

let hasEvaluatedInitialEntry = false;
let loadedViaHomeRefresh = false;

/**
 * Returns true only when the browser initially loaded or refreshed while on "/".
 * Navigating to "/" via SPA links or starting from any other route returns false.
 */
export function checkStartedOnHomeRefresh(): boolean {
  if (typeof window === "undefined") return false;
  if (!hasEvaluatedInitialEntry) {
    hasEvaluatedInitialEntry = true;
    loadedViaHomeRefresh = window.location.pathname === "/";
  }
  return loadedViaHomeRefresh;
}

export function clearHomeRefreshFlag(): void {
  hasEvaluatedInitialEntry = true;
  loadedViaHomeRefresh = false;
}
