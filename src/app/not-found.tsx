import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";
import { NotFoundClientControls } from "@/components/NotFoundClientControls";
import { PROFILE } from "@/data/portfolio";

export const metadata: Metadata = {
  title: "404 — Page Not Found | Aakash (@Vorpalv2)",
  description:
    "The page you are looking for does not exist. Return to Aakash's portfolio.",
  robots: {
    index: false,
    follow: true,
  },
};

const QUICK_LINKS = [
  { label: "Process", href: "/#process" },
  { label: "Work", href: "/#work" },
  { label: "Capabilities", href: "/#capabilities" },
  { label: "Desktop", href: "/#desktop" },
  { label: "Contact", href: "/#contact" },
];

export default function NotFound() {
  return (
    <div className="min-h-[100svh] bg-canvas text-crimson flex flex-col justify-between overflow-x-clip">
      {/* Top Minimal Editorial Header */}
      <header className="w-full border-b border-crimson/12 bg-white/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 h-14 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Return to Aakash Home"
            className="w-[108px] text-crimson block hover:opacity-80 transition-opacity"
          >
            <Wordmark className="w-full h-auto block" />
          </Link>

          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-crimson/80">
            <span className="pulse-diamond" aria-hidden="true" />
            <span>HTTP 404 // ROUTE NOT FOUND</span>
          </div>
        </div>
      </header>

      {/* Main Split Editorial 404 Stage */}
      <main className="flex-1 flex items-center">
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 md:px-8 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline + Live Path Chip + Recovery CTAs */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            <span className="oval-pill text-crimson border-crimson">
              Error 404
            </span>

            <h1 className="mt-6 text-[clamp(2.4rem,5vw,4.25rem)] leading-[1.03] tracking-[-0.03em] font-normal text-crimson">
              <span className="block">Looks like this route</span>
              <span className="font-serif italic font-normal block mt-1">
                took a wrong turn
              </span>
            </h1>

            <p className="mt-5 max-w-md text-[14.5px] sm:text-[15px] leading-relaxed text-crimson/78">
              The page you&apos;re looking for was moved, renamed, or never
              shipped to production. Jump back to the homepage or explore a
              section directly below.
            </p>

            <NotFoundClientControls />

            {/* Quick Portfolio Section Links */}
            <nav
              aria-label="Portfolio sections"
              className="mt-8 pt-6 border-t border-crimson/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] font-medium text-crimson"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-crimson/55 mr-1">
                Jump to:
              </span>
              {QUICK_LINKS.map((item) => (
                <Link key={item.href} href={item.href} className="nav-wipe">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right Column: Clean Transparent 404 Illustration directly on the canvas */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex justify-center lg:justify-end">
            <img
              src="/images/aakash-404.png?v=2"
              alt="Dizzy Aakash holding a broken 404 browser window — Error 404: Page Not Found"
              className="w-full max-w-[440px] h-auto block select-none"
            />
          </div>
        </div>
      </main>

      {/* Subtle Bottom Metadata Bar */}
      <footer className="w-full border-t border-crimson/12 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 py-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-crimson/70">
          <span>
            {PROFILE.name} ({PROFILE.handle}) · {PROFILE.location}
          </span>
          <a
            href={PROFILE.links.email}
            className="font-serif italic normal-case text-[14px] tracking-normal text-crimson nav-wipe"
          >
            {PROFILE.email}
          </a>
        </div>
      </footer>
    </div>
  );
}
