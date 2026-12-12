"use client";

import { useRef, useState, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";
import { LocalTime } from "./LocalTime";
import { usePortfolioData } from "./PortfolioDataProvider";
import { ProjectMedia } from "./ProjectMedia";
import { isVideoMediaUrl } from "@/lib/media";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function HeroSection() {
  const { profile: PROFILE, projects: SELECTED_PROJECTS } = usePortfolioData();
  const containerRef = useRef<HTMLElement>(null);
  const reelWrapRef = useRef<HTMLDivElement>(null);
  const mosaicTrackRef = useRef<HTMLDivElement>(null);
  const mosaicScrollRef = useRef<HTMLDivElement>(null);
  const mosaicCardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reelMediaRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeReelIdx, setActiveReelIdx] = useState(0);

  const advanceReel = () => {
    if (SELECTED_PROJECTS.length <= 1) return;
    setActiveReelIdx((prev) => (prev + 1) % SELECTED_PROJECTS.length);
  };

  // Smart showreel pacing:
  // - Image slides auto-advance after 3.4s.
  // - Video slides restart from 0:00, pause background videos, and wait until
  //   the video finishes (`onEnded`) before advancing to the next project.
  useEffect(() => {
    const count = SELECTED_PROJECTS.length;
    if (count === 0) return;

    const currentIdx = activeReelIdx % count;
    const currentProject = SELECTED_PROJECTS[currentIdx];
    const currentIsVideo = isVideoMediaUrl(currentProject?.image);

    reelMediaRefs.current.forEach((el, idx) => {
      if (!(el instanceof HTMLVideoElement)) return;
      if (idx === currentIdx) {
        el.currentTime = 0;
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      } else {
        el.pause();
      }
    });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Smoothly slide the single-row filmstrip horizontally to focus the active card
    // (uses container.scrollTo instead of scrollIntoView so vertical page scroll is never hijacked)
    const scroller = mosaicScrollRef.current;
    const activeCard = mosaicCardRefs.current[currentIdx];
    if (scroller && activeCard) {
      const targetLeft =
        activeCard.offsetLeft -
        scroller.clientWidth / 2 +
        activeCard.offsetWidth / 2;
      scroller.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reduced ? "auto" : "smooth",
      });
    }

    if (reduced || count <= 1 || currentIsVideo) return;

    const id = window.setTimeout(() => {
      setActiveReelIdx((prev) => (prev + 1) % count);
    }, 3400);
    return () => window.clearTimeout(id);
  }, [activeReelIdx, SELECTED_PROJECTS]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const isMobile = window.innerWidth <= 768;
        // Timed to fire right as the 60/40 split-curtain finishes peeling open (matching load/sheet_02 Row 3!)
        const preloaderLiftDelay = isMobile ? 2.1 : 3.45;

        // Sequenced post-preloader hero choreography (INLINE SCRIPT 9 + load/sheet_02 Row 3-4)
        const introTl = gsap.timeline({ delay: preloaderLiftDelay });
        introTl
          .from(
            ".hero-h1-line",
            {
              opacity: 0,
              filter: "blur(10px)",
              y: 15,
              duration: 0.6,
              ease: isMobile ? "power3.out" : "power1.out",
              stagger: { each: 0.1, from: "start" },
              clearProps: "filter,transform,opacity",
            },
            0.05
          )
          .from(
            ".hero-reel-pop",
            {
              scale: 0,
              opacity: 0,
              transformOrigin: "center bottom",
              duration: 0.8,
              ease: "power2.out",
              clearProps: "transform,opacity",
            },
            isMobile ? 0.15 : 0.28
          )
          .from(
            ".hero-meta",
            {
              y: 28,
              opacity: 0,
              duration: isMobile ? 0.5 : 0.6,
              ease: "power1.out",
              clearProps: "transform,opacity",
            },
            isMobile ? 0.25 : 0.65
          );

        // Desktop: centered dark reel expands smoothly to full-bleed 100vw dark takeover + bento scroll
        if (!isMobile && reelWrapRef.current) {
          gsap.fromTo(
            reelWrapRef.current,
            {
              width: "min(560px, 86vw)",
              borderRadius: "4px",
            },
            {
              width: "100vw",
              borderRadius: "0px",
              ease: "none",
              scrollTrigger: {
                trigger: ".hero-reel-stage",
                start: "top 86%",
                end: "top 8%",
                scrub: true,
              },
            }
          );

          // Parallax upward reveal of the 3-column dark project mosaic inside the expanded dark takeover
          if (mosaicTrackRef.current) {
            gsap.fromTo(
              mosaicTrackRef.current,
              { y: 60 },
              {
                y: -40,
                ease: "none",
                scrollTrigger: {
                  trigger: ".hero-reel-stage",
                  start: "top 25%",
                  end: "bottom top",
                  scrub: true,
                },
              }
            );
          }
        }
      });
    },
    { scope: containerRef }
  );

  const activeProject = SELECTED_PROJECTS[activeReelIdx % SELECTED_PROJECTS.length] ?? SELECTED_PROJECTS[0];

  return (
    <section
      id="top"
      ref={containerRef}
      className="relative bg-canvas text-crimson overflow-x-clip"
    >
      {/* Top Viewport Band — reserves clean space under the fixed scroll-shrinking Header */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 pt-[142px] sm:pt-[186px] md:pt-[298px]">
        {/* Editorial Thesis Statement (right-aligned on desktop & mobile matching Neutomni video) */}
        <div className="mt-4 sm:mt-8 md:mt-10 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-start-6 md:col-span-7 lg:col-start-6 lg:col-span-6 pl-4 sm:pl-8 md:pl-0">
            <h1 className="text-[clamp(2rem,4.5vw,4.1rem)] leading-[1.06] tracking-[-0.03em] font-normal text-crimson">
              <span className="hero-h1-line block">
                I engineer software &amp;
              </span>
              <span className="hero-h1-line block">
                hardware for people who care
              </span>
              <span className="hero-h1-line font-serif italic font-normal tracking-[-0.015em] block">
                as much as I do
              </span>
            </h1>
            <p className="hero-h1-line mt-4 max-w-md text-[14px] sm:text-[15px] leading-relaxed text-crimson/75">
              {PROFILE.bioShort}
            </p>
          </div>
        </div>

        {/* Metadata Row: sits cleanly above the dark showreel on BOTH desktop & mobile */}
        <div className="hero-meta mt-10 md:mt-14 pb-4 md:pb-5 flex items-end justify-between gap-4">
          <LocalTime className="text-crimson" />

          <a
            href="#contact"
            className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-crimson hover:opacity-80 transition-opacity"
          >
            <span className="pulse-diamond" aria-hidden="true" />
            <span>{PROFILE.availability}</span>
          </a>
        </div>
      </div>

      {/* Scroll-Expanding Dark Showcase Reel Stage (matching desktop/sheet_01 dark mosaic takeover!) */}
      <div className="hero-reel-stage relative w-full flex justify-center pt-1 pb-12 md:pb-20">
        <div
          ref={reelWrapRef}
          className="hero-reel-pop relative mx-auto overflow-hidden bg-obsidian text-white shadow-[0_30px_90px_rgba(20,20,20,0.22)] w-full md:w-[560px]"
        >
          {/* Main Full-Bleed Active Showreel Viewport */}
          <div className="relative aspect-[16/10] sm:aspect-[16/9] max-h-[84vh] w-full overflow-hidden">
            {SELECTED_PROJECTS.map((proj, idx) => (
              <div
                key={proj.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                  idx === activeReelIdx ? "opacity-100 z-10" : "opacity-0 z-0"
                } ${
                  proj.imageFit === "contain-dark"
                    ? "bg-[#0D0D0D] flex items-center justify-center px-6 sm:px-10 py-14"
                    : ""
                }`}
              >
                <ProjectMedia
                  ref={(el) => {
                    reelMediaRefs.current[idx] = el;
                  }}
                  src={proj.image}
                  alt={`${proj.name} — ${proj.summary}`}
                  autoPlay={idx === activeReelIdx % SELECTED_PROJECTS.length}
                  loop={SELECTED_PROJECTS.length <= 1}
                  onEnded={() => {
                    if (idx === activeReelIdx % SELECTED_PROJECTS.length) {
                      advanceReel();
                    }
                  }}
                  onError={() => {
                    if (idx === activeReelIdx % SELECTED_PROJECTS.length) {
                      window.setTimeout(advanceReel, 3400);
                    }
                  }}
                  className={
                    proj.imageFit === "contain-dark"
                      ? "w-full h-auto max-h-full object-contain rounded-md border border-white/10"
                      : "w-full h-full object-cover object-center"
                  }
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/92 via-obsidian/28 to-obsidian/65" />
              </div>
            ))}

            {/* Top HUD inside Dark Reel */}
            <div className="relative z-20 flex items-center justify-between px-4 sm:px-8 pt-4 sm:pt-7 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-white/85">
              <span className="inline-flex items-center gap-2">
                <span className="w-2 h-2 bg-crimson inline-block rotate-45" />
                {activeProject.name}
              </span>
              <span className="hidden sm:inline opacity-75">
                {activeProject.tags.join(" · ")}
              </span>
            </div>

            {/* Bottom Controls & Project Switcher inside Dark Reel */}
            <div className="absolute bottom-0 left-0 right-0 z-20 px-4 sm:px-8 pb-4 sm:pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
              <div>
                <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-white/65 mb-1">
                  SHIPPED SYSTEMS ({activeReelIdx + 1} / {SELECTED_PROJECTS.length})
                </p>
                <h2 className="text-lg sm:text-2xl md:text-3xl font-medium tracking-tight text-white">
                  {activeProject.name}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {SELECTED_PROJECTS.map((proj, idx) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setActiveReelIdx(idx)}
                    aria-label={`Preview ${proj.name}`}
                    className={`h-1.5 transition-all duration-300 cursor-pointer ${
                      idx === activeReelIdx
                        ? "w-8 sm:w-10 bg-crimson"
                        : "w-3.5 sm:w-4 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                ))}
                <a
                  href="#work"
                  className="ml-2 sm:ml-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-obsidian hover:bg-crimson hover:text-white transition-colors font-mono text-[10px] sm:text-[11px] uppercase tracking-wider rounded-sm"
                >
                  <span>Explore</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </a>
              </div>
            </div>
          </div>

          {/* Single-Row Auto-Scrolling Filmstrip synced to the active Showreel project */}
          <div
            ref={mosaicTrackRef}
            className="hidden md:block relative bg-obsidian border-t border-white/10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-10 z-10 bg-gradient-to-r from-obsidian to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 z-10 bg-gradient-to-l from-obsidian to-transparent"
            />

            <div
              ref={mosaicScrollRef}
              className="flex flex-nowrap gap-3.5 px-6 pb-8 pt-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SELECTED_PROJECTS.map((proj, idx) => {
                const isActive = idx === activeReelIdx % SELECTED_PROJECTS.length;
                return (
                  <button
                    key={proj.id}
                    ref={(el) => {
                      mosaicCardRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => setActiveReelIdx(idx)}
                    className={`group shrink-0 w-[235px] lg:w-[265px] xl:w-[285px] text-left overflow-hidden bg-[#1D1D1D] border transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "border-crimson opacity-100 scale-[1.02] shadow-[0_0_24px_rgba(207,24,48,0.22)]"
                        : "border-white/10 opacity-55 hover:opacity-95"
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <ProjectMedia
                        src={proj.image}
                        alt={proj.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-white/85">
                      <span className="truncate">{proj.index} {proj.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
