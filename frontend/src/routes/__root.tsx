import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useNavigate,
  useLocation,
} from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Phone,
  MessageCircle,
  FileEdit,
} from "lucide-react";

import appCss from "../styles.css?url";
import { API_BASE } from "@/config";
import { reportAppError } from "../lib/app-error-reporting";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageSplashOverlay } from "@/components/PageSplashOverlay";
import { AdmissionPamphletModal } from "@/components/AdmissionPamphletModal";
import { Toaster } from "@/components/ui/sonner";
import { checkStartedOnHomeRefresh, clearHomeRefreshFlag } from "@/lib/routeSplashMeta";
import logoImg from "../images/brotherhoodtitle.jpg";
import Lenis from "lenis";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportAppError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Brotherhood Matriculation Hr. Sec. School" },
      { name: "description", content: "Brotherhood Matriculation Hr. Sec. School, Neelankarai, Chennai — shaping future leaders through quality education, discipline, and values since 1991." },
      { name: "keywords", content: "Brotherhood School, Brotherhood Matriculation Higher Secondary School, Neelankarai School, Palavakkam School, Chennai Matriculation School, Admissions Chennai" },
      { name: "robots", content: "index, follow" },
      { name: "theme-color", content: "#0a2b18" },
      { name: "author", content: "Brotherhood Matriculation Hr. Sec. School" },
      { property: "og:site_name", content: "Brotherhood Matriculation Hr. Sec. School" },
      { property: "og:title", content: "Brotherhood Matriculation Hr. Sec. School — Neelankarai, Chennai" },
      { property: "og:description", content: "Character formation through quality education at Brotherhood Matriculation Hr. Sec. School, Chennai." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "icon",
        href: logoImg,
        type: "image/jpeg",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,300;1,9..144,400;1,9..144,600;1,9..144,700&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const schoolSchema = {
    "@context": "https://schema.org",
    "@type": "School",
    name: "Brotherhood Matriculation Higher Secondary School",
    url: "https://brotherhood-demo-olive.vercel.app",
    foundingDate: "1991",
    telephone: "+91-44-2440133",
    email: "brotherhood2005@gmail.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "2nd Street, Kazura Garden, Neelankarai, Palavakkam",
      addressLocality: "Chennai",
      addressRegion: "TN",
      postalCode: "600041",
      addressCountry: "IN",
    },
  };

  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schoolSchema) }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const navigate = useNavigate();
  const location = useLocation();
  const lenisRef = useRef<Lenis | null>(null);

  // Initialize global Lenis smooth scroll
  useEffect(() => {
    if (typeof window === "undefined") return;

    const lenis = new Lenis({
      duration: 0.9,
      lerp: 0.12,
      gestureOrientation: "vertical",
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let animationFrameId = 0;

    function raf(time: number) {
      if (!document.hidden) {
        lenis.raf(time);
      }
      animationFrameId = requestAnimationFrame(raf);
    }

    animationFrameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(animationFrameId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const isAdmin = location.pathname.startsWith("/admin");
  const [splashVisible, setSplashVisible] = useState(() => !isAdmin);

  // Track public page views for Admin Site Analytics
  useEffect(() => {
    if (typeof window === "undefined" || isAdmin) return;
    const storageKey = "brotherhood_visitor_id";
    let visitorId = "";
    try {
      visitorId = localStorage.getItem(storageKey) || "";
      if (!visitorId) {
        visitorId =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(storageKey, visitorId);
      }
    } catch {
      visitorId = `v-${Date.now()}`;
    }

    const ua = navigator.userAgent.toLowerCase();
    const deviceType = /ipad|tablet/.test(ua)
      ? "Tablet"
      : /mobi|android|iphone/.test(ua)
        ? "Mobile"
        : "Desktop";

    fetch(`${API_BASE}/analytics/track/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        path: location.pathname || "/",
        visitor_id: visitorId,
        referrer: document.referrer || undefined,
        device_type: deviceType,
      }),
    }).catch(() => {});
  }, [location.pathname, isAdmin]);

  useEffect(() => {
    // Evaluate initial entry route once; clear home-refresh flag upon navigating away from "/"
    checkStartedOnHomeRefresh();
    if (location.pathname !== "/") {
      clearHomeRefreshFlag();
    }

    // Ensure every route change starts cleanly from the top Hero section
    const resetToHeroTop = () => {
      lenisRef.current?.scrollTo(0, { immediate: true });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetToHeroTop();
    const rafId = requestAnimationFrame(resetToHeroTop);
    return () => cancelAnimationFrame(rafId);
  }, [location.pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Main Content Wrapper - Instant loading */}
      <div className="relative z-0 bg-[#05140b]">
        {!isAdmin && (
          <PageSplashOverlay
            pathname={location.pathname}
            onVisibilityChange={setSplashVisible}
          />
        )}
        {!isAdmin && !splashVisible && <SiteHeader />}
        {!isAdmin && (
          <AdmissionPamphletModal
            pathname={location.pathname}
            splashVisible={splashVisible}
          />
        )}
        <main key={location.pathname} className="min-h-screen">
          <Outlet />
        </main>
        {!isAdmin && <SiteFooter />}
        <Toaster position="top-right" richColors closeButton />

        {/* Global Floating Action Buttons - Hidden on admin console and during splash */}
        {!isAdmin && !splashVisible && (
          <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col gap-3 sm:gap-4 items-end pointer-events-auto">
            {/* Floating Enquiry Button */}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/admissions/enquiry-form"
                className="group flex items-center bg-white border border-gray-200 shadow-xl rounded-full p-1 hover:bg-[#0a2b18] hover:border-[#0a2b18] transition-all duration-500 ease-in-out hover:-translate-y-1"
              >
                <div className="h-10 w-10 bg-[#f7faf8] group-hover:bg-white/10 rounded-full flex items-center justify-center shrink-0 transition-colors">
                  <FileEdit className="h-4 w-4 text-[#1b4d32] group-hover:text-white transition-colors" />
                </div>
                <span className="text-sm font-medium text-[#0a2b18] group-hover:text-white transition-all duration-500 ease-in-out max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-[150px] group-hover:opacity-100 group-hover:px-3">Enquire Now</span>
              </Link>
            </motion.div>

            {/* Floating Call Button */}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <a
                href="tel:0442440133"
                className="group flex items-center bg-white border border-gray-200 shadow-xl rounded-full p-1 hover:bg-[#0a2b18] hover:border-[#0a2b18] transition-all duration-500 ease-in-out hover:-translate-y-1"
              >
                <div className="h-10 w-10 bg-[#f7faf8] group-hover:bg-white/10 rounded-full flex items-center justify-center shrink-0 transition-colors">
                  <Phone className="h-4 w-4 text-[#1b4d32] group-hover:text-white transition-colors" />
                </div>
                <span className="text-sm font-medium text-[#0a2b18] group-hover:text-white transition-all duration-500 ease-in-out max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-[150px] group-hover:opacity-100 group-hover:px-3">Call Us</span>
              </a>
            </motion.div>

            {/* Floating WhatsApp Button */}
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <a
                href="https://wa.me/919884204848"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center bg-[#25D366] border border-[#25D366] shadow-[0_8px_16px_rgba(37,211,102,0.3)] rounded-full p-1 hover:bg-[#20ba5a] hover:border-[#20ba5a] transition-all duration-500 ease-in-out hover:-translate-y-1"
              >
                <div className="h-10 w-10 bg-white/20 rounded-full flex items-center justify-center shrink-0 transition-colors">
                  <MessageCircle className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-medium text-white tracking-wide transition-all duration-500 ease-in-out max-w-0 overflow-hidden whitespace-nowrap opacity-0 group-hover:max-w-[150px] group-hover:opacity-100 group-hover:px-3">WhatsApp</span>
              </a>
            </motion.div>
          </div>
        )}
        <Analytics />
      </div>
    </QueryClientProvider>
  );
}
