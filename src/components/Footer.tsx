"use client";

import { useRef, useState } from "react";
import { LocalTime } from "./LocalTime";
import { Wordmark } from "./Wordmark";
import { StickerThoughtPopover } from "./StickerThoughtPopover";
import { usePortfolioData } from "./PortfolioDataProvider";

const SECTION_LINKS = [
  { label: "Process", href: "#process" },
  { label: "Selected Work", href: "#work" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Desktop", href: "#desktop" },
  { label: "Contact", href: "#contact" },
];

export function Footer() {
  const { profile: PROFILE } = usePortfolioData();
  const SOCIAL_LINKS = [
    { label: "GitHub", href: PROFILE.links.github },
    { label: "LinkedIn", href: PROFILE.links.linkedin },
    { label: "Email", href: PROFILE.links.email },
    { label: "Previous Portfolio", href: PROFILE.links.legacyPortfolio },
  ];
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const footerStickerRef = useRef<HTMLButtonElement>(null);

  return (
    <footer className="sticky bottom-0 z-0 bg-crimson text-white pt-10 md:pt-12 pb-3 md:pb-5 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-5 md:px-8">
        {/* Top Metadata & Link Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-16 md:pb-24 items-start">
          {/* Left Email */}
          <div className="md:col-span-4">
            <a
              href={PROFILE.links.email}
              className="font-serif italic text-lg sm:text-xl text-white nav-wipe"
            >
              {PROFILE.email}
            </a>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.1em] text-white/75">
              {PROFILE.location} · {PROFILE.handle}
            </p>
          </div>

          {/* Center Live Local Time */}
          <div className="md:col-span-4">
            <LocalTime className="text-white" />
          </div>

          {/* Right Two-Column Links */}
          <div className="md:col-span-4 grid grid-cols-2 gap-6 text-[14px]">
            <ul className="space-y-1.5">
              {SOCIAL_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                    className="nav-wipe text-white/95 hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            <ul className="space-y-1.5">
              {SECTION_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="nav-wipe text-white/95 hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Full-Width White Architectural Wordmark with Neutomni-exact continuously morphing emblem + Aakash sticker perched on H */}
        <div className="w-full pt-8 sm:pt-10">
          <div className="relative w-full">
            <Wordmark
              className="w-full h-auto block text-white"
              label="AAKASH"
              morphingEmblem
            />
            <button
              ref={footerStickerRef}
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
              }}
            >
              {!thoughtOpen && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden md:flex items-center gap-1 absolute -top-6 -left-8 px-2 py-0.5 rounded-full bg-white text-crimson shadow-md font-mono text-[9px] uppercase tracking-wider whitespace-nowrap opacity-0 translate-y-1 group-hover/sticker:opacity-100 group-hover/sticker:translate-y-0 transition-all duration-200"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-crimson" />
                  say hi
                </span>
              )}
              <img
                src="/images/aakash-sticker.png"
                alt="Aakash sticker"
                className="w-full h-auto block select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.22)]"
              />
            </button>
          </div>
        </div>
      </div>

      <StickerThoughtPopover
        open={thoughtOpen}
        onClose={() => setThoughtOpen(false)}
        anchorRef={footerStickerRef}
        direction="up"
      />
    </footer>
  );
}
