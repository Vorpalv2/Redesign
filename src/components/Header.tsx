"use client";

import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Wordmark";
import { LocalTime } from "./LocalTime";
import { StickerThoughtPopover } from "./StickerThoughtPopover";
import { usePortfolioData } from "./PortfolioDataProvider";

const NAV_LINKS = [
  { label: "Process", href: "#process" },
  { label: "Work", href: "#work" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Desktop", href: "#desktop" },
  { label: "Contact", href: "#contact" },
];

/**
 * Exact Neutomni scroll-shrinking header:
 * - At y = 0 (desktop): giant full-width AAKASH wordmark across the top, with
 *   role tagline (left), nav links (center), and italic email (right) directly beneath.
 * - As you scroll 0..260px: the monumental wordmark smoothly shrinks left-aligned
 *   into the 108px compact navbar mark while the tagline fades out and the nav bar
 *   settles seamlessly into a 56px fixed header!
 * - On mobile: full-width wordmark at top with tagline left + 3-bar hamburger right,
 *   collapsing cleanly to a compact fixed bar on scroll.
 */
export function Header() {
  const { profile: PROFILE } = usePortfolioData();
  const MOBILE_SOCIALS = [
    { label: "GitHub", href: PROFILE.links.github },
    { label: "LinkedIn", href: PROFILE.links.linkedin },
    { label: "Email", href: PROFILE.links.email },
    { label: "Previous Portfolio", href: PROFILE.links.legacyPortfolio },
  ];
  const [menuOpen, setMenuOpen] = useState(false);
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const [scrollP, setScrollP] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [vpWidth, setVpWidth] = useState(1440);
  const rafRef = useRef<number | null>(null);
  const stickerBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateMetrics = () => {
      setVpWidth(window.innerWidth);
      setIsMobile(window.innerWidth < 768);
    };
    updateMetrics();

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const threshold = window.innerWidth < 768 ? 140 : 240;
        const p = Math.max(0, Math.min(1, window.scrollY / threshold));
        setScrollP(p);
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateMetrics, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateMetrics);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Smooth interpolation from giant 100% wordmark -> compact 106px navbar logo
  const compact = scrollP > 0.85;
  const minScale = isMobile ? 0.28 : 0.082;
  const wordmarkScale = 1 - scrollP * (1 - minScale);
  const taglineOpacity = Math.max(0, 1 - scrollP * 2.2);
  const stickerOpacity = Math.max(0, 1 - scrollP * 2.5);

  // Dynamically size header height from the exact rendered wordmark aspect ratio (1400×220)
  // so there is always clean breathing room between AAKASH and the tagline / nav / hamburger at every width!
  const horizPad = vpWidth >= 768 ? 64 : vpWidth >= 640 ? 48 : 32;
  const wordmarkW = Math.min(1376, Math.max(280, vpWidth - horizPad));
  const naturalWordmarkH = wordmarkW * (220 / 1400);
  const wordmarkTop = Math.round((isMobile ? 16 : 32) - scrollP * (isMobile ? 0 : 14));
  const navClearance = isMobile ? 54 : 46;
  const headerHeight = Math.max(
    isMobile ? 54 : 56,
    Math.round(wordmarkTop + wordmarkScale * naturalWordmarkH + (1 - scrollP) * navClearance)
  );

  return (
    <>
      <header
        aria-label="Primary navigation"
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          scrollP > 0.65
            ? "bg-white/95 backdrop-blur-md border-b border-crimson/12 shadow-[0_2px_18px_rgba(207,24,48,0.05)]"
            : "bg-transparent"
        }`}
      >
        <div
          className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 relative"
          style={{ height: `${headerHeight}px` }}
        >
          {/* Monumental -> Compact Left-Aligned Shrinking Wordmark + Clickable Sticker */}
          <div
            className="block absolute left-4 sm:left-6 md:left-8 right-4 sm:right-6 md:right-8 text-crimson will-change-transform origin-top-left"
            style={{
              top: `${wordmarkTop}px`,
              transform: `scale(${wordmarkScale})`,
              pointerEvents: "auto",
            }}
          >
            <div className="relative w-full">
              <a href="#top" aria-label="Aakash Home" className="block w-full">
                <Wordmark className="w-full h-auto block" />
              </a>
              {/* Interactive Aakash sticker perched on the flat crossbar of "H" — click to pop the Thinking Bubble directly from the sticker! */}
              {stickerOpacity > 0.01 && (
                <button
                  ref={stickerBtnRef}
                  type="button"
                  onClick={() => setThoughtOpen((prev) => !prev)}
                  aria-label="Open Aakash thinking bubble contact form"
                  aria-expanded={thoughtOpen}
                  title="Click to say hi!"
                  className="group/sticker absolute z-20 cursor-pointer origin-bottom transition-transform duration-300 ease-out hover:-rotate-3 hover:scale-105 focus-visible:outline-none"
                  style={{
                    left: "87.3%",
                    bottom: "50.5%",
                    width: "8.8%",
                    opacity: stickerOpacity,
                    pointerEvents: stickerOpacity > 0.15 ? "auto" : "none",
                  }}
                >
                  {/* Tiny playful hover thought-dots above head */}
                  {!thoughtOpen && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none hidden md:flex items-center gap-1 absolute -top-6 -left-8 px-2 py-0.5 rounded-full bg-white border border-crimson/35 shadow-sm font-mono text-[9px] uppercase tracking-wider text-crimson whitespace-nowrap opacity-0 translate-y-1 group-hover/sticker:opacity-100 group-hover/sticker:translate-y-0 transition-all duration-200"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-crimson" />
                      say hi
                    </span>
                  )}
                  <img
                    src="/images/aakash-sticker.png"
                    alt="Aakash sticker"
                    className="w-full h-auto block select-none drop-shadow-[0_4px_10px_rgba(20,20,20,0.14)]"
                  />
                </button>
              )}
            </div>
          </div>

          <StickerThoughtPopover
            open={thoughtOpen && stickerOpacity > 0.15}
            onClose={() => setThoughtOpen(false)}
            anchorRef={stickerBtnRef}
            direction="down"
          />

          {/* Nav Row: sits cleanly underneath wordmark while shrinking, then centers vertically in compact 56px bar */}
          <div
            className="hero-nav absolute left-4 sm:left-6 md:left-8 right-4 sm:right-6 md:right-8 flex items-center justify-between gap-4 text-[13px] sm:text-[14px] font-medium text-crimson"
            style={{
              bottom: compact ? "50%" : "6px",
              transform: compact ? "translateY(50%)" : "translateY(0%)",
            }}
          >
            {/* Left Role Tagline (fades out as wordmark shrinks into its slot) */}
            <div
              className="tracking-[-0.01em] whitespace-nowrap transition-opacity duration-150"
              style={{
                opacity: taglineOpacity,
                pointerEvents: taglineOpacity < 0.1 ? "none" : "auto",
              }}
            >
              {PROFILE.roleLine}
            </div>

            {/* Center Navigation Links (desktop) */}
            <nav
              aria-label="Section links"
              className="hidden md:flex items-center gap-6 lg:gap-7"
            >
              {NAV_LINKS.map((link) => (
                <a key={link.href} href={link.href} className="nav-wipe">
                  {link.label}
                </a>
              ))}
            </nav>

            {/* Right Email (desktop) */}
            <div className="hidden md:flex items-center">
              <a
                href={PROFILE.links.email}
                className="font-serif italic text-[15px] sm:text-[16px] nav-wipe"
              >
                {PROFILE.email}
              </a>
            </div>

            {/* Mobile 3-line Menu Button (matches Neutomni mobile top-right ≡ icon) */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex flex-col items-end justify-center gap-[4px] w-9 h-9 text-crimson cursor-pointer"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
            >
              <span className="w-6 h-[1.8px] bg-crimson block" />
              <span className="w-6 h-[1.8px] bg-crimson block" />
              <span className="w-4 h-[1.8px] bg-crimson block" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Crimson Drawer (1:1 match to Neutomni mobile hamburger menu!) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mobile menu"
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-[90] bg-crimson text-white flex flex-col justify-between md:hidden transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          menuOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        {/* Top Edge: Full-width white AAKASH wordmark + tagline (left) & crisp X (right) */}
        <div className="px-4 pt-3">
          <div className="w-full">
            <Wordmark className="w-full h-auto block text-white" label="AAKASH" />
          </div>
          <div className="mt-3 flex items-center justify-between gap-4">
            <span className="text-[13.5px] font-medium tracking-[-0.01em] text-white/95">
              {PROFILE.roleLine}
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center w-9 h-9 text-white hover:opacity-75 transition-opacity cursor-pointer"
              aria-label="Close navigation menu"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 3L17 17M17 3L3 17"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="square"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Large Upright Editorial Serif Navigation Links */}
        <nav
          aria-label="Mobile section links"
          className="px-4 flex flex-col gap-1.5 my-auto py-4"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="font-serif font-normal text-[40px] sm:text-[46px] leading-[1.12] tracking-[-0.02em] text-white hover:opacity-80 transition-opacity"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Full-Bleed Dashed Perforated Divider */}
        <div className="w-full border-t border-dashed border-white/85" />

        {/* Lower Section: Italic Email, Vertical Social Links, Live IST Clock + White Diamond OPEN FOR WORK */}
        <div className="px-4 pt-5 pb-6 flex flex-col justify-between gap-6">
          <a
            href={PROFILE.links.email}
            className="font-serif italic text-[20px] leading-snug text-white nav-wipe w-fit"
          >
            {PROFILE.email}
          </a>

          <ul className="flex flex-col gap-1.5 text-[15px] font-normal text-white/95">
            {MOBILE_SOCIALS.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className="nav-wipe"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex items-end justify-between gap-4">
            <LocalTime className="text-white" />

            <a
              href="#contact"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-white"
            >
              <span className="pulse-diamond-white" aria-hidden="true" />
              <span>{PROFILE.availability}</span>
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
